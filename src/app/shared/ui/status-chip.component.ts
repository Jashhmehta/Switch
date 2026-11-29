import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  APPLICATION_STATUS_LABELS,
  type ApplicationStatus,
} from '../../core/models/application.model';

@Component({
  selector: 'app-status-chip',
  template: `<span class="chip t-micro" [class]="'status-' + status()">{{ label() }}</span>`,
  styles: `
    .chip {
      display: inline-flex;
      align-items: center;
      padding: 2px var(--space-2);
      border-radius: var(--radius-sm);
      border: 1px solid transparent;
      white-space: nowrap;
    }
    .status-applied {
      background: var(--surface-sunk);
      color: var(--text-muted);
      border-color: var(--border);
    }
    .status-screening {
      background: var(--info-soft);
      color: var(--info);
    }
    .status-interview {
      background: var(--good-soft);
      color: var(--good);
    }
    .status-offer {
      background: var(--good);
      // Not a literal white: on the dark theme's lighter green that falls to
      // 1.94:1. --on-good carries the right label colour for each theme.
      color: var(--on-good);
    }
    .status-rejected {
      background: var(--danger-soft);
      color: var(--danger);
    }
    .status-withdrawn {
      background: transparent;
      color: var(--text-muted);
      border-color: var(--border);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusChipComponent {
  readonly status = input.required<ApplicationStatus>();

  protected readonly label = computed(() => APPLICATION_STATUS_LABELS[this.status()]);
}
