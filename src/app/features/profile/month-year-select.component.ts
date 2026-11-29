import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MONTHS, monthOf, toIsoMonth, yearOf, yearOptions } from './month-year.util';

/**
 * A month select and a year select over a single ISO date, which is always
 * stored as the 1st of the chosen month. Both must be chosen before a value
 * is emitted, so a half-filled pair reads as null rather than as a guess.
 */
@Component({
  selector: 'app-month-year-select',
  imports: [MatFormFieldModule, MatSelectModule],
  template: `
    <fieldset class="group" [disabled]="disabled()">
      <legend class="legend">{{ label() }}</legend>
      <div class="selects">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Month</mat-label>
          <mat-select
            [value]="month()"
            [disabled]="disabled()"
            [attr.aria-label]="label() + ' month'"
            (valueChange)="onMonth($event)"
          >
            @for (name of months; track name; let i = $index) {
              <mat-option [value]="i + 1">{{ name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Year</mat-label>
          <mat-select
            [value]="year()"
            [disabled]="disabled()"
            [attr.aria-label]="label() + ' year'"
            (valueChange)="onYear($event)"
          >
            @for (option of years; track option) {
              <mat-option [value]="option">{{ option }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>
      @if (error()) {
        <p class="error">{{ error() }}</p>
      }
    </fieldset>
  `,
  styles: `
    .group {
      margin: 0;
      padding: 0;
      border: none;
      min-width: 0;
    }
    .legend {
      padding: 0;
      margin-bottom: var(--space-1);
      font-size: 13px;
      color: var(--text-muted);
    }
    .selects {
      display: flex;
      gap: var(--space-2);
    }
    .selects mat-form-field {
      flex: 1;
      min-width: 0;
    }
    .error {
      margin: var(--space-1) 0 0;
      font-size: 12px;
      color: var(--danger);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonthYearSelectComponent {
  readonly label = input.required<string>();
  readonly disabled = input<boolean>(false);
  readonly error = input<string | null>(null);

  /** ISO date, the 1st of the month, or null. */
  readonly value = model<string | null>(null);

  protected readonly months = MONTHS;
  protected readonly years = yearOptions();

  protected readonly month = computed(() => monthOf(this.value()));
  protected readonly year = computed(() => yearOf(this.value()));

  protected onMonth(month: number): void {
    this.pendingMonth = month;
    const year = this.year() ?? this.pendingYear;
    this.value.set(year === null ? null : toIsoMonth(year, month));
  }

  protected onYear(year: number): void {
    this.pendingYear = year;
    const month = this.month() ?? this.pendingMonth;
    this.value.set(month === null ? null : toIsoMonth(year, month));
  }

  /** Held so either select can be chosen first without losing the other. */
  private pendingMonth: number | null = null;
  private pendingYear: number | null = null;
}
