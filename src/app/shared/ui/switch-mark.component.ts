import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The SWITCH mark, inlined rather than loaded as an <img>.
 *
 * Inline so it stays crisp at any size and so its fills can be pointed at
 * theme tokens later without swapping files. The source of truth is
 * public/switch-mark.svg, which is the same artwork: keep them in step.
 *
 * Decorative here, since the wordmark beside it already names the app, so it
 * is hidden from assistive technology rather than read out twice.
 */
@Component({
  selector: 'app-switch-mark',
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="48" height="48" rx="11" fill="#1e2128" />
      <rect x="8" y="16" width="32" height="16" rx="8" fill="#2d6cdf" />
      <circle cx="32" cy="24" r="5.8" fill="#ffffff" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      line-height: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SwitchMarkComponent {
  /** Roughly the cap height of the 13px wordmark beside it. */
  readonly size = input<number>(18);
}
