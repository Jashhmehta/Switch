import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import type { ScoreBreakdown } from '../../core/models/job.model';
import { breakdownSummary, scoreBand } from '../../core/utils/score.util';

@Component({
  selector: 'app-score-badge',
  imports: [MatTooltipModule],
  template: `
    <span
      class="badge"
      [class]="'band-' + band()"
      [matTooltip]="tooltip()"
      matTooltipPosition="above"
    >
      @if (score() === null) {
        <span>Not scored</span>
      } @else {
        <span class="value t-tabular">{{ score() }}</span><span class="max">/100</span>
      }
    </span>
  `,
  styles: `
    .badge {
      display: inline-flex;
      align-items: baseline;
      gap: 1px;
      padding: 2px var(--space-2);
      border-radius: var(--radius-sm);
      font-size: 13px;
      line-height: 1.3;
      white-space: nowrap;
    }
    .value {
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    .max {
      font-size: 11px;
      opacity: 0.75;
    }
    .band-strong {
      background: var(--good-soft);
      color: var(--good);
    }
    .band-fair {
      background: var(--info-soft);
      color: var(--info);
    }
    .band-weak {
      background: var(--warn-soft);
      color: var(--warn);
    }
    .band-unscored {
      background: var(--surface-sunk);
      color: var(--text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScoreBadgeComponent {
  readonly score = input<number | null>(null);
  readonly breakdown = input<ScoreBreakdown | null>(null);

  protected readonly band = computed(() => scoreBand(this.score()));
  protected readonly tooltip = computed(() => breakdownSummary(this.breakdown()));
}
