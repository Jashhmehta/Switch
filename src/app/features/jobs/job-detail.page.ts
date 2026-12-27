import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Title } from '@angular/platform-browser';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  JOB_SOURCE_LABELS,
  LEGIT_LABELS,
  linkHost,
  postingLinks,
  ROLE_TRACK_LABELS,
  type Job,
} from '../../core/models/job.model';
import {
  APPLICATION_STATUS_LABELS,
  type ApplicationStatus,
} from '../../core/models/application.model';
import { ApplicationsService } from '../../core/services/applications.service';
import { ToastService } from '../../core/services/toast.service';
import {
  ApplicationDialogComponent,
  type ApplicationDialogData,
} from '../applications/application-dialog.component';
import { JobsService } from '../../core/services/jobs.service';
import { pageTitle } from '../../core/title.strategy';
import { formatDate } from '../../core/utils/date.util';
import { ConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { FieldRowComponent } from '../../shared/ui/field-row.component';
import { FoundByChipComponent } from '../../shared/ui/found-by-chip.component';
import { FreshnessPillComponent } from '../../shared/ui/freshness-pill.component';
import { ScoreBadgeComponent } from '../../shared/ui/score-badge.component';
import { StatusChipComponent } from '../../shared/ui/status-chip.component';
// Hidden 2026-12: resumes are generated outside the portal for now. Backend intact.
// import { ResumePanelComponent } from '../resume/resume-panel.component';
import { ScorePanelComponent } from './score-panel.component';
import { DismissDialogComponent } from './dismiss-dialog.component';

@Component({
  selector: 'app-job-detail-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatSelectModule,
    MatTooltipModule,
    EmptyStateComponent,
    FieldRowComponent,
    FoundByChipComponent,
    FreshnessPillComponent,
    ScoreBadgeComponent,
    StatusChipComponent,
    ScorePanelComponent,
    // Hidden 2026-12: see the import above.
    // ResumePanelComponent,
  ],
  templateUrl: './job-detail.page.html',
  styleUrl: './job-detail.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobDetailPage {
  private readonly jobsService = inject(JobsService);
  private readonly applications = inject(ApplicationsService);
  private readonly dialog = inject(MatDialog);
  private readonly title = inject(Title);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  /** Bound from the route parameter by withComponentInputBinding. */
  readonly id = input.required<string>();

  protected readonly job = signal<Job | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly savingStatus = signal(false);
  protected readonly dismissing = signal(false);

  protected readonly statusOptions = (
    Object.keys(APPLICATION_STATUS_LABELS) as ApplicationStatus[]
  ).map((value) => ({ value, label: APPLICATION_STATUS_LABELS[value] }));

  private readonly reloadToken = signal(0);

  constructor() {
    effect(() => {
      const id = this.id();
      this.reloadToken();
      void this.load(id);
    });
  }

  private async load(id: string): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const job = await this.jobsService.getById(id);
      this.job.set(job);
      // The route carries no title, so this is what the tab reads: the
      // company, which identifies the tab, rather than the word "Job".
      this.title.setTitle(pageTitle(job?.company));
    } catch (cause) {
      this.job.set(null);
      this.error.set(
        cause instanceof Error
          ? cause.message
          : 'Could not load this job. Check the connection and try again.',
      );
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Hiding a job that has already been applied to would lose track of it, so
   * that one case asks first, before the reason is worth collecting.
   */
  protected async dismiss(job: Job): Promise<void> {
    if (job.isApplied) {
      const confirmed = await firstValueFrom(
        this.dialog
          .open(ConfirmDialogComponent, {
            data: {
              title: 'You have applied to this one',
              message:
                `You applied to ${job.roleTitle} at ${job.company}. Hiding it takes it out ` +
                'of the jobs list, and the application stays in Applications. Hide it anyway?',
              confirmLabel: 'Hide it anyway',
            },
          })
          .afterClosed(),
      );
      if (!confirmed) return;
    }

    // The reason is required, so it is collected before anything is written.
    const picked = await firstValueFrom(
      this.dialog.open(DismissDialogComponent, { autoFocus: 'first-tabbable' }).afterClosed(),
    );
    if (!picked) return;

    this.dismissing.set(true);
    try {
      const feedbackId = await this.jobsService.dismiss(job.id, picked.code, picked.detail);
      // Back to the list, where the job is now gone, with the undo attached
      // to the toast rather than hidden on a page the user has just left.
      await this.router.navigate(['/jobs']);
      this.toast.action('Marked not interested', 'Undo', () => {
        void this.undoDismiss(job.id, feedbackId);
      });
    } catch {
      // Already surfaced through the toast.
    } finally {
      this.dismissing.set(false);
    }
  }

  /** Undo takes back the feedback row it wrote, not the job's whole history. */
  private async undoDismiss(id: string, feedbackId: string): Promise<void> {
    try {
      await this.jobsService.restore(id, feedbackId);
      this.toast.info('Restored.');
      this.reload();
    } catch {
      // Already surfaced through the toast.
    }
  }

  protected async restore(job: Job): Promise<void> {
    this.dismissing.set(true);
    try {
      await this.jobsService.restore(job.id);
      this.toast.info('Back in the list.');
      this.reload();
    } catch {
      // Already surfaced through the toast.
    } finally {
      this.dismissing.set(false);
    }
  }

  protected reload(): void {
    this.reloadToken.update((n) => n + 1);
  }

  protected openApplicationDialog(): void {
    const job = this.job();
    if (!job) {
      return;
    }
    const data: ApplicationDialogData = {
      jobId: job.id,
      company: job.company,
      roleTitle: job.roleTitle,
      isEdit: job.isApplied,
    };

    this.dialog
      .open(ApplicationDialogComponent, { data })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.reload();
        }
      });
  }

  protected async changeStatus(status: ApplicationStatus): Promise<void> {
    const job = this.job();
    if (!job?.applicationId) {
      return;
    }
    this.savingStatus.set(true);
    try {
      await this.applications.updateStatus(job.applicationId, status);
      this.reload();
    } finally {
      this.savingStatus.set(false);
    }
  }

  protected readonly trackLabel = computed(() => {
    const job = this.job();
    return job ? ROLE_TRACK_LABELS[job.roleTrack] : '';
  });

  /** Where to apply and where it was listed, resolved in one place. */
  protected readonly links = computed(() =>
    postingLinks(this.job()?.applyLink ?? null, this.job()?.listingUrl ?? null),
  );

  /**
   * The Facts panel lists both URLs separately, even when they match. On the
   * detail page the point is the whole record, not quick scanning, so seeing
   * that the two are the same is itself the useful fact.
   */
  protected readonly applyHost = computed(() => linkHost(this.job()?.applyLink ?? null));
  protected readonly listingHost = computed(() => linkHost(this.job()?.listingUrl ?? null));

  protected readonly sourceLabel = computed(() => {
    const job = this.job();
    return job ? JOB_SOURCE_LABELS[job.source] : '';
  });

  protected readonly legitLabel = computed(() => {
    const job = this.job();
    if (!job || job.legit === null) {
      return 'Not checked';
    }
    return LEGIT_LABELS[job.legit];
  });

  protected readonly postedLabel = computed(() => {
    const job = this.job();
    if (!job) {
      return '';
    }
    return job.postedAt ? formatDate(job.postedAt) : 'Date not stated';
  });

  protected readonly capturedLabel = computed(() => {
    const job = this.job();
    return job ? formatDate(job.capturedAt) : '';
  });
}
