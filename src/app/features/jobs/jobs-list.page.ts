import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import {
  filtersFromParams,
  isDefaultFilters,
  paramsFromFilters,
} from '../../core/models/job-filters.params';
import { DEFAULT_JOB_FILTERS, type Job, type JobFilters } from '../../core/models/job.model';
import { JobsService } from '../../core/services/jobs.service';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';
import { JobCardComponent } from './job-card.component';
import { JobFiltersComponent } from './job-filters.component';

@Component({
  selector: 'app-jobs-list-page',
  imports: [
    MatButtonModule,
    PageHeaderComponent,
    JobFiltersComponent,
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

  /** The URL is the source of truth for the filter bar. */
  protected readonly filters = computed<JobFilters>(() => filtersFromParams(this.queryParams()));

  private readonly queryParams = toSignal(this.route.queryParams.pipe(takeUntilDestroyed()), {
    initialValue: this.route.snapshot.queryParams,
  });

  protected readonly jobs = signal<Job[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly skeletons = [0, 1, 2, 3, 4, 5];

  protected readonly isDefault = computed(() => isDefaultFilters(this.filters()));

  protected readonly countLine = computed(() => {
    const all = this.jobs();
    const notApplied = all.filter((job) => !job.isApplied).length;
    const jobWord = all.length === 1 ? 'job' : 'jobs';
    return `${all.length} ${jobWord}, ${notApplied} not applied`;
  });

  /** Bumped by Try again so a retry re-runs the same filters. */
  private readonly reloadToken = signal(0);

  constructor() {
    effect(() => {
      const filters = this.filters();
      this.reloadToken();
      void this.load(filters);
    });
  }

  private async load(filters: JobFilters): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      this.jobs.set(await this.jobsService.list(filters));
    } catch (cause) {
      this.jobs.set([]);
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
}
