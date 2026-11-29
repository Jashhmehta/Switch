import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ThemeService, type ThemeChoice } from '../../core/services/theme.service';

interface Option {
  value: ThemeChoice;
  label: string;
  icon: string;
}

/**
 * A three-way segmented control, not a sun and moon toggle: a two-state
 * toggle cannot express System, which is the default.
 */
@Component({
  selector: 'app-theme-toggle',
  imports: [MatIconModule, MatTooltipModule],
  template: `
    <div class="segmented" role="radiogroup" aria-label="Theme">
      @for (option of options; track option.value) {
        <button
          type="button"
          role="radio"
          class="segment"
          [class.is-selected]="theme.choice() === option.value"
          [attr.aria-checked]="theme.choice() === option.value"
          [matTooltip]="option.label + ' theme'"
          (click)="theme.set(option.value)"
        >
          <mat-icon aria-hidden="true">{{ option.icon }}</mat-icon>
          <span class="sr-only">{{ option.label }}</span>
        </button>
      }
    </div>
  `,
  styles: `
    .segmented {
      display: flex;
      flex: none;
      padding: 2px;
      border: 1px solid var(--border);
      border-radius: 999px;
      background: var(--surface-sunk);
    }
    .segment {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 28px;
      padding: 0;
      border: none;
      border-radius: 999px;
      background: none;
      color: var(--text-muted);
      cursor: pointer;
    }
    .segment:hover {
      color: var(--text);
    }
    .segment.is-selected {
      background: var(--surface);
      color: var(--accent);
      box-shadow: var(--shadow-card);
    }
    .segment mat-icon {
      width: 18px;
      height: 18px;
      font-size: 18px;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemeToggleComponent {
  protected readonly theme = inject(ThemeService);

  protected readonly options: readonly Option[] = [
    { value: 'system', label: 'System', icon: 'brightness_auto' },
    { value: 'light', label: 'Light', icon: 'light_mode' },
    { value: 'dark', label: 'Dark', icon: 'dark_mode' },
  ];
}
