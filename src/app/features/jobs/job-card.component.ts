import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { JOB_SOURCE_LABELS, type Job } from '../../core/models/job.model';
import { FoundByChipComponent } from '../../shared/ui/found-by-chip.component';
import { FreshnessPillComponent } from '../../shared/ui/freshness-pill.component';
import { ScoreBadgeComponent } from '../../shared/ui/score-badge.component';
import { StatusChipComponent } from '../../shared/ui/status-chip.component';

@Component({
  selector: 'app-job-card',
  imports: [
    RouterLink,
    FoundByChipComponent,
    FreshnessPillComponent,
    ScoreBadgeComponent,
    StatusChipComponent,
  ],
  templateUrl: './job-card.component.html',
  styleUrl: './job-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobCardComponent {
  readonly job = input.required<Job>();

  protected readonly sourceLabel = computed(() => {
    const job = this.job();
    return job.sourceSite ?? JOB_SOURCE_LABELS[job.source];
  });
}
