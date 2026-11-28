import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Icon, one sentence of what would appear here, optional action. */
@Component({
  selector: 'app-empty-state',
  imports: [MatIconModule],
  template: `
    <div class="empty">
      <mat-icon class="icon" aria-hidden="true">{{ icon() }}</mat-icon>
      <p class="message">{{ message() }}</p>
      <ng-content />
    </div>
  `,
  styles: `
    .empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-6) var(--space-4);
      text-align: center;
    }
    .icon {
      width: 32px;
      height: 32px;
      font-size: 32px;
      color: var(--text-muted);
    }
    .message {
      margin: 0;
      max-width: 46ch;
      font-size: 14px;
      color: var(--text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  readonly icon = input<string>('inbox');
  readonly message = input.required<string>();
}
