import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  DESCRIPTION_PLACEHOLDER,
  EMPLOYMENT_TYPES,
  EXPERIENCE_FLAG_HINT,
  WORK_MODES,
  type Employment,
  type EmploymentInput,
} from '../../core/models/profile.model';
import { EmploymentService } from '../../core/services/employment.service';
import { valueOf } from '../../shared/list-ops';
import { EmploymentDraftStore } from './employment-draft.store';
import { MonthYearSelectComponent } from './month-year-select.component';

export interface EmploymentDialogData {
  /** The row being edited, or null when adding. */
  employment: Employment | null;
  /** Where a new row sorts: after everything already there. */
  nextSortOrder: number;
}

@Component({
  selector: 'app-employment-dialog',
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MonthYearSelectComponent,
  ],
  templateUrl: './employment-dialog.component.html',
  styleUrl: './employment-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmploymentDialogComponent {
  private readonly dialogRef =
    inject<MatDialogRef<EmploymentDialogComponent, boolean>>(MatDialogRef);
  private readonly employmentService = inject(EmploymentService);
  private readonly drafts = inject(EmploymentDraftStore);

  protected readonly data = inject<EmploymentDialogData>(MAT_DIALOG_DATA);

  protected readonly employmentTypes = EMPLOYMENT_TYPES;
  protected readonly workModes = WORK_MODES;
  protected readonly descriptionPlaceholder = DESCRIPTION_PLACEHOLDER;
  protected readonly experienceFlagHint = EXPERIENCE_FLAG_HINT;

  protected readonly title = signal('');
  protected readonly company = signal('');
  protected readonly employmentType = signal<string>('Full-time');
  protected readonly location = signal('');
  protected readonly workMode = signal('');
  protected readonly startDate = signal<string | null>(null);
  protected readonly endDate = signal<string | null>(null);
  protected readonly isCurrent = signal(false);
  protected readonly description = signal('');
  protected readonly countsTowardExperience = signal(true);

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly submitted = signal(false);

  protected readonly isEdit = this.data.employment !== null;
  protected readonly read = valueOf;

  protected readonly endBeforeStart = computed(() => {
    const start = this.startDate();
    const end = this.endDate();
    return start !== null && end !== null && end < start;
  });

  protected readonly titleError = computed(() =>
    this.submitted() && this.title().trim().length === 0 ? 'A job title is needed.' : null,
  );

  protected readonly companyError = computed(() =>
    this.submitted() && this.company().trim().length === 0 ? 'A company is needed.' : null,
  );

  protected readonly startError = computed(() =>
    this.submitted() && this.startDate() === null ? 'A start month and year are needed.' : null,
  );

  protected readonly endError = computed(() => {
    if (this.isCurrent()) return null;
    if (this.endBeforeStart()) return 'The end date is before the start date.';
    if (this.submitted() && this.endDate() === null) {
      return 'An end month and year are needed, unless this is your current role.';
    }
    return null;
  });

  constructor() {
    const existing = this.data.employment;
    if (existing) {
      this.title.set(existing.title);
      this.company.set(existing.company);
      this.employmentType.set(existing.employmentType || 'Full-time');
      this.location.set(existing.location);
      this.workMode.set(existing.workMode);
      this.startDate.set(existing.startDate);
      this.endDate.set(existing.endDate);
      this.isCurrent.set(existing.isCurrent);
      this.description.set(existing.description);
      this.countsTowardExperience.set(existing.countsTowardExperience);
    }

    // Feeds the header figure while the dialog is open, so a changed date
    // moves the total before anything is saved.
    effect(() => {
      const start = this.startDate();
      this.drafts.set({
        id: existing?.id ?? null,
        span: {
          startDate: start ?? '',
          endDate: this.endDate(),
          isCurrent: this.isCurrent(),
          countsTowardExperience: this.countsTowardExperience(),
        },
      });
    });

    this.dialogRef.afterClosed().subscribe(() => this.drafts.clear());
  }

  /** Ticking current disables End and clears whatever was in it. */
  protected onCurrentChange(checked: boolean): void {
    this.isCurrent.set(checked);
    if (checked) {
      this.endDate.set(null);
    }
  }

  protected cancel(): void {
    this.dialogRef.close(false);
  }

  protected async save(): Promise<void> {
    this.submitted.set(true);
    this.error.set(null);

    const start = this.startDate();
    if (
      this.title().trim().length === 0 ||
      this.company().trim().length === 0 ||
      start === null ||
      (!this.isCurrent() && this.endDate() === null) ||
      this.endBeforeStart()
    ) {
      return;
    }

    const input: EmploymentInput = {
      title: this.title(),
      company: this.company(),
      employmentType: this.employmentType(),
      location: this.location(),
      workMode: this.workMode(),
      startDate: start,
      endDate: this.isCurrent() ? null : this.endDate(),
      isCurrent: this.isCurrent(),
      description: this.description(),
      countsTowardExperience: this.countsTowardExperience(),
      sortOrder: this.data.employment?.sortOrder ?? this.data.nextSortOrder,
    };

    this.saving.set(true);
    try {
      const existing = this.data.employment;
      if (existing) {
        await this.employmentService.update(existing.id, input);
      } else {
        await this.employmentService.create(input);
      }
      this.dialogRef.close(true);
    } catch (cause) {
      this.error.set(cause instanceof Error ? cause.message : 'Could not save the role.');
    } finally {
      this.saving.set(false);
    }
  }
}
