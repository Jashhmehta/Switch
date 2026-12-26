import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FOUND_BY_LABELS, type FoundBy } from '../../core/models/job.model';

/**
 * Which sweep found the job, from the generated found_by column.
 *
 * Claude and Muse are deliberately different hues rather than different
 * shades of one, because the only thing this chip is for is telling the two
 * apart at a glance in a list. Both are the soft background with the strong
 * foreground used by the status chips, so it sits in the same family.
 */
@Component({
  selector: 'app-found-by-chip',
  template: `<span class="chip t-micro" [class]="'found-' + foundBy()">{{ label() }}</span>`,
  styles: `
    .chip {
      display: inline-flex;
      align-items: center;
      padding: 2px var(--space-2);
      border-radius: var(--radius-sm);
      border: 1px solid transparent;
      white-space: nowrap;
    }
    .found-claude {
      background: var(--info-soft);
      color: var(--info);
    }
    .found-muse {
      background: var(--warn-soft);
      color: var(--warn);
    }
    .found-other {
      background: var(--surface-sunk);
      color: var(--text-muted);
      border-color: var(--border);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FoundByChipComponent {
  readonly foundBy = input.required<FoundBy>();

  protected readonly label = computed(() => FOUND_BY_LABELS[this.foundBy()]);
}
