import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Label left, value right. The job detail page is built from these. */
@Component({
  selector: 'app-field-row',
  template: `
    <div class="row">
      <span class="label">{{ label() }}</span>
      <span class="value">
        @if (value()) {
          {{ value() }}
        } @else {
          <ng-content />
        }
      </span>
    </div>
  `,
  styles: `
    .row {
      display: flex;
      gap: var(--space-3);
      padding: var(--space-2) 0;
      border-bottom: 1px solid var(--border);
      font-size: 14px;
    }
    .row:last-child {
      border-bottom: none;
    }
    .label {
      flex: 0 0 120px;
      font-size: 13px;
      color: var(--text-muted);
    }
    .value {
      flex: 1;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    @media (max-width: 480px) {
      .row {
        flex-direction: column;
        gap: var(--space-1);
      }
      .label {
        flex: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldRowComponent {
  readonly label = input.required<string>();
  readonly value = input<string | null>(null);
}
