import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { ScoreBreakdown } from '../../core/models/job.model';
import { scoreBand, scoreComponents } from '../../core/utils/score.util';

/** Large score, the four components as labelled bars, penalties below. */
@Component({
  selector: 'app-score-panel',
  template: `
    <section class="card">
      <h2 class="card-title">Confidence score</h2>

      @if (score() === null) {
        <p class="muted">This job has not been scored.</p>
      } @else {
        <p class="headline" [class]="'band-' + band()">
          <span class="value t-tabular">{{ score() }}</span>
          <span class="max">out of 100</span>
        </p>

        @if (components().length === 0) {
          <p class="muted no-breakdown">No breakdown was recorded.</p>
        } @else {
          <ul class="bars">
            @for (component of components(); track component.label) {
              <li class="bar-row">
                <span class="bar-label">{{ component.label }}</span>
                <span
                  class="track"
                  role="img"
                  [attr.aria-label]="
                    component.label + ' ' + component.value + ' out of ' + component.max
                  "
                >
                  <span
                    class="fill"
                    [style.width.%]="(component.value / component.max) * 100"
                  ></span>
                </span>
                <span class="bar-value t-tabular">{{ component.value }}/{{ component.max }}</span>
              </li>
            }
          </ul>
        }

        @if (penalties().length > 0) {
          <ul class="penalties">
            @for (penalty of penalties(); track penalty.reason) {
              <li>
                <span>{{ penalty.reason }}</span>
                <span class="t-tabular">{{ penalty.points }}</span>
              </li>
            }
          </ul>
        }
      }
    </section>
  `,
  styles: `
    .headline {
      display: flex;
      align-items: baseline;
      gap: var(--space-2);
      margin: 0 0 var(--space-4);
    }
    .value {
      font-size: 36px;
      font-weight: 600;
      line-height: 1;
    }
    .max {
      font-size: 13px;
      color: var(--text-muted);
    }
    .band-strong .value {
      color: var(--good);
    }
    .band-fair .value {
      color: var(--info);
    }
    .band-weak .value {
      color: var(--warn);
    }

    .bars,
    .penalties {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .bar-row {
      display: grid;
      grid-template-columns: 1fr 2fr auto;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-1) 0;
      font-size: 13px;
    }
    .bar-label {
      color: var(--text-muted);
    }
    .track {
      height: 6px;
      border-radius: 3px;
      background: var(--surface-sunk);
      overflow: hidden;
    }
    .fill {
      display: block;
      height: 100%;
      background: var(--accent);
    }
    .bar-value {
      color: var(--text-muted);
    }

    .penalties {
      margin-top: var(--space-3);
      padding-top: var(--space-3);
      border-top: 1px solid var(--border);
      color: var(--warn);
      font-size: 13px;
    }
    .penalties li {
      display: flex;
      justify-content: space-between;
      gap: var(--space-3);
      padding: var(--space-1) 0;
    }
    .no-breakdown {
      font-size: 13px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScorePanelComponent {
  readonly score = input<number | null>(null);
  readonly breakdown = input<ScoreBreakdown | null>(null);

  protected readonly band = computed(() => scoreBand(this.score()));
  protected readonly components = computed(() => scoreComponents(this.breakdown()));
  protected readonly penalties = computed(() => this.breakdown()?.penalties ?? []);
}
