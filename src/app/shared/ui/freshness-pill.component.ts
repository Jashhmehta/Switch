import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { daysSince, freshnessOf } from '../../core/utils/freshness.util';

/**
 * Freshness, computed from the posted date every time it renders. Nothing here
 * is stored, so the label moves on its own as days pass.
 */
@Component({
  selector: 'app-freshness-pill',
  template: `<span class="pill" [class]="'tone-' + freshness().tone">{{
    freshness().label
  }}</span>`,
  styles: `
    .pill {
      display: inline-flex;
      align-items: center;
      font-size: 13px;
      line-height: 1.2;
      white-space: nowrap;
    }
    .tone-fresh {
      color: var(--good);
      font-weight: 600;
    }
    .tone-neutral {
      color: var(--text);
    }
    .tone-stale,
    .tone-unknown {
      color: var(--text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FreshnessPillComponent {
  /** ISO date, or null when the posting did not state one. */
  readonly postedAt = input<string | null>(null);

  protected readonly freshness = computed(() => freshnessOf(daysSince(this.postedAt())));
}
