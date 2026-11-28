import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** A single number with its label. No chart, so no hover layer. */
@Component({
  selector: 'app-stat-tile',
  template: `
    <div class="tile">
      <span class="label t-micro">{{ label() }}</span>
      <span class="value t-tabular">{{ value() }}</span>
      @if (note()) {
        <span class="note t-secondary">{{ note() }}</span>
      }
    </div>
  `,
  styles: `
    .tile {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      box-shadow: var(--shadow-card);
      padding: var(--space-4);
      height: 100%;
    }
    .label {
      color: var(--text-muted);
    }
    .value {
      font-size: 28px;
      font-weight: 600;
      line-height: 1.1;
      font-variant-numeric: tabular-nums;
    }
    .note {
      margin-top: auto;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatTileComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly note = input<string | null>(null);
}
