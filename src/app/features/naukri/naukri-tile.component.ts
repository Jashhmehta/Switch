import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Direction } from '../../core/models/naukri.model';
import { DeltaChipComponent } from './delta-chip.component';

/**
 * One metric: its current value, its delta against the previous run, and a
 * caption. A run with nothing before it shows the value and no delta.
 */
@Component({
  selector: 'app-naukri-tile',
  imports: [DeltaChipComponent],
  template: `
    <div class="tile">
      <span class="label t-micro">{{ label() }}</span>
      <span class="row">
        <span class="value t-tabular">{{ value() }}</span>
        <app-delta-chip [delta]="delta()" [direction]="direction()" [suffix]="suffix()" />
      </span>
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
    .row {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: var(--space-2);
    }
    .value {
      font-size: 26px;
      font-weight: 600;
      line-height: 1.1;
      font-variant-numeric: tabular-nums;
    }
    .note {
      margin-top: auto;
      padding-top: var(--space-1);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NaukriTileComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly delta = input<number | null>(null);
  readonly direction = input<Direction>('up-good');
  readonly suffix = input('');
  readonly note = input<string | null>(null);
}
