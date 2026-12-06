import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { deltaTone, formatDelta, type Direction } from '../../core/models/naukri.model';

/**
 * A delta against the previous run, coloured by whether the movement is good
 * for him rather than by its sign.
 *
 * With no previous run there is nothing to show, so it renders nothing at
 * all. Not a zero, and not a dash pretending to be a delta.
 */
@Component({
  selector: 'app-delta-chip',
  template: `
    @if (label(); as text) {
      <span class="chip" [class]="'is-' + tone()">
        <span aria-hidden="true">{{ text }}</span>
        <span class="sr-only">{{ spoken() }}</span>
      </span>
    }
  `,
  styles: `
    .chip {
      display: inline-flex;
      align-items: center;
      padding: 2px var(--space-2);
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .is-good {
      background: var(--good-soft);
      color: var(--good);
    }
    .is-bad {
      background: var(--danger-soft);
      color: var(--danger);
    }
    .is-flat {
      background: var(--surface-sunk);
      color: var(--text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeltaChipComponent {
  readonly delta = input<number | null>(null);
  readonly direction = input<Direction>('up-good');
  readonly suffix = input('');

  protected readonly label = computed(() => formatDelta(this.delta(), this.suffix()));
  protected readonly tone = computed(() => deltaTone(this.delta(), this.direction()));

  protected readonly spoken = computed(() => {
    const value = this.delta();
    if (value === null) return '';
    if (value === 0) return 'unchanged from the previous run';
    const word = value > 0 ? 'up' : 'down';
    return `${word} ${Math.abs(value)}${this.suffix()} from the previous run`;
  });
}
