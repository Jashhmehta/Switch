import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import {
  filtersFromParams,
  isDefaultFilters,
  paramsFromFilters,
} from '../../core/models/job-filters.params';
import {
  DEFAULT_JOB_FILTERS,
  type FoundBy,
  type Job,
  type JobFilters,
} from '../../core/models/job.model';
import { JobsService } from '../../core/services/jobs.service';
import { ToastService } from '../../core/services/toast.service';
import { formatDate } from '../../core/utils/date.util';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';
import { FoundByChipComponent } from '../../shared/ui/found-by-chip.component';
import { JobCardComponent } from './job-card.component';
import { JobFiltersComponent } from './job-filters.component';
import { AddJobDialogComponent } from './add-job-dialog.component';

@Component({
  selector: 'app-jobs-list-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    PageHeaderComponent,
    JobFiltersComponent,
    FoundByChipComponent,
    JobCardComponent,
    EmptyStateComponent,
  ],
  templateUrl: './jobs-list.page.html',
  styleUrl: './jobs-list.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobsListPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly jobsService = inject(JobsService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  /** The URL is the source of truth for the filter bar. */
  protected readonly filters = computed<JobFilters>(() => filtersFromParams(this.queryParams()));

  private readonly queryParams = toSignal(this.route.queryParams.pipe(takeUntilDestroyed()), {
    initialValue: this.route.snapshot.queryParams,
  });

  protected readonly jobs = signal<Job[]>([]);
  /**
   * Every dismissed job, not just the ones matching the filter bar: this list
   * is for reviewing what has been rejected and taking back a mistake, so a
   * count that moves with the filters would hide exactly the wrong rows.
   */
  protected readonly hidden = signal<Job[]>([]);
  protected readonly showHidden = signal(false);
  protected readonly restoring = signal(false);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly skeletons = [0, 1, 2, 3, 4, 5];
  protected readonly formatDate = formatDate;

  protected readonly isDefault = computed(() => isDefaultFilters(this.filters()));

  protected readonly hiddenLine = computed(() => `Dismissed (${this.hidden().length})`);

  protected readonly countLine = computed(() => {
    const all = this.jobs();
    const notApplied = all.filter((job) => !job.isApplied).length;
    const jobWord = all.length === 1 ? 'job' : 'jobs';
    return `${all.length} ${jobWord}, ${notApplied} not applied`;
  });

  /**
   * Who found what, across every job rather than the filtered set. This is
   * the number that will show the Muse pipeline coming to life, so it should
   * not move when the filter bar does.
   */
  protected readonly foundByCounts = signal<Record<FoundBy, number> | null>(null);

  protected readonly foundByLine = computed(() => {
    const counts = this.foundByCounts();
    return counts === null ? null : `${counts.claude} Claude · ${counts.muse} Muse`;
  });

  /** Bumped by Try again so a retry re-runs the same filters. */
  private readonly reloadToken = signal(0);

  constructor() {
    effect(() => {
      const filters = this.filters();
      this.reloadToken();
      // Any dismissal or restore, including an undo clicked from a toast
      // raised on another page, lands here.
      this.jobsService.version();
      void this.load(filters);
    });
  }

  private async load(filters: JobFilters): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      // Both lists in one round trip's worth of waiting.
      const [visible, dismissed, foundBy] = await Promise.all([
        this.jobsService.list(filters),
        this.jobsService.listDismissed(),
        this.jobsService.countsByFoundBy(),
      ]);
      this.jobs.set(visible);
      this.hidden.set(dismissed);
      this.foundByCounts.set(foundBy);
    } catch (cause) {
      this.jobs.set([]);
      this.hidden.set([]);
      this.error.set(
        cause instanceof Error
          ? cause.message
          : 'Could not load jobs. Check the connection and try again.',
      );
    } finally {
      this.loading.set(false);
    }
  }

  protected applyFilters(change: Partial<JobFilters>): void {
    const next = { ...this.filters(), ...change };
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: paramsFromFilters(next),
      replaceUrl: true,
    });
  }

  protected clearFilters(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: paramsFromFilters(DEFAULT_JOB_FILTERS),
      replaceUrl: true,
    });
  }

  protected reload(): void {
    this.reloadToken.update((n) => n + 1);
  }

  protected async restore(job: Job): Promise<void> {
    this.restoring.set(true);
    try {
      await this.jobsService.restore(job.id);

      // Moved here rather than waiting for the refetch to say so. The write
      // has already succeeded, so the list can show the truth immediately;
      // the reload below then resyncs ordering and anything else that moved.
      this.hidden.update((rows) => rows.filter((row) => row.id !== job.id));
      this.jobs.update((rows) => [{ ...job, dismissedAt: null, dismissedReason: null }, ...rows]);

      this.toast.info(`${job.company} is back in the list.`);
    } catch {
      // Already surfaced through the toast.
    } finally {
      this.restoring.set(false);
    }
  }

  protected openAddJob(): void {
    const ref = this.dialog.open(AddJobDialogComponent, {
      autoFocus: 'first-tabbable',
      maxHeight: '90vh',
    });

    ref.afterClosed().subscribe((result) => {
      if (!result) return;
      if (result.isDuplicate) {
        // The user chose to open the job they already had rather than add a
        // second copy of it.
        void this.router.navigate(['/jobs', result.jobId]);
        return;
      }
      this.toast.info('Job added, and recorded in Applications.');
      this.reload();
    });
  }
}
