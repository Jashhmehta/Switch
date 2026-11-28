import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Placeholder blocks shown while a page loads, so the layout does not jump
 * when the real content arrives. Hidden from assistive technology: the page
 * announces its loading state in text instead.
 */
@Component({
  selector: 'app-skeleton',
  template: `
    <div class="skeleton-group" aria-hidden="true">
      @for (block of blocks(); track $index) {
        <div class="skeleton" [style.height.px]="height()"></div>
      }
    </div>
  `,
  styles: `
    .skeleton-group {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SkeletonComponent {
  readonly count = input<number>(3);
  readonly height = input<number>(96);

  protected readonly blocks = computed(() => Array.from({ length: this.count() }));
}
