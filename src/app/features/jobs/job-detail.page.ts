import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  JOB_SOURCE_LABELS,
  LEGIT_LABELS,
  ROLE_TRACK_LABELS,
  type Job,
} from '../../core/models/job.model';
import { RESUME_PHASE_B_TOOLTIP } from '../../core/models/resume.model';
import { JobsService } from '../../core/services/jobs.service';
import { formatDate } from '../../core/utils/date.util';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { FieldRowComponent } from '../../shared/ui/field-row.component';
import { FreshnessPillComponent } from '../../shared/ui/freshness-pill.component';
import { ScoreBadgeComponent } from '../../shared/ui/score-badge.component';
import { StatusChipComponent } from '../../shared/ui/status-chip.component';
import { ScorePanelComponent } from './score-panel.component';

@Component({
  selector: 'app-job-detail-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatTooltipModule,
    EmptyStateComponent,
    FieldRowComponent,
    FreshnessPillComponent,
    ScoreBadgeComponent,
    StatusChipComponent,
    ScorePanelComponent,
  ],
  templateUrl: './job-detail.page.html',
  styleUrl: './job-detail.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobDetailPage {
  private readonly jobsService = inject(JobsService);

  /** Bound from the route parameter by withComponentInputBinding. */
  readonly id = input.required<string>();

  protected readonly job = signal<Job | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly resumeTooltip = RESUME_PHASE_B_TOOLTIP;
  protected readonly applyTooltip = 'Application tracking arrives at the next build step';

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
      this.job.set(await this.jobsService.getById(id));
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

  protected reload(): void {
    this.reloadToken.update((n) => n + 1);
  }

  protected readonly trackLabel = computed(() => {
    const job = this.job();
    return job ? ROLE_TRACK_LABELS[job.roleTrack] : '';
  });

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
