import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import type { Education, EducationInput } from '../../core/models/profile.model';
import { EducationService } from '../../core/services/education.service';
import { valueOf } from '../../shared/list-ops';
import { yearOptions } from './month-year.util';

export interface EducationDialogData {
  education: Education | null;
  nextSortOrder: number;
}

@Component({
  selector: 'app-education-dialog',
  imports: [MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit qualification' : 'Add qualification' }}</h2>

    <mat-dialog-content>
      <form class="form" (submit)="$event.preventDefault()">
        <mat-form-field appearance="outline">
          <mat-label>Institution</mat-label>
          <input
            matInput
            required
            [value]="institution()"
            (input)="institution.set(read($event))"
            autocomplete="off"
          />
          @if (institutionError()) {
            <mat-error>{{ institutionError() }}</mat-error>
          }
        </mat-form-field>

        <div class="pair">
          <mat-form-field appearance="outline">
            <mat-label>Degree</mat-label>
            <input
              matInput
              [value]="degree()"
              (input)="degree.set(read($event))"
              autocomplete="off"
            />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Field</mat-label>
            <input
              matInput
              [value]="field()"
              (input)="field.set(read($event))"
              autocomplete="off"
            />
          </mat-form-field>
        </div>

        <div class="pair">
          <mat-form-field appearance="outline">
            <mat-label>Start year</mat-label>
            <mat-select [value]="startYear()" (valueChange)="startYear.set($event)">
              <mat-option [value]="null">Not stated</mat-option>
              @for (year of years; track year) {
                <mat-option [value]="year">{{ year }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>End year</mat-label>
            <mat-select [value]="endYear()" (valueChange)="endYear.set($event)">
              <mat-option [value]="null">Not stated</mat-option>
              @for (year of years; track year) {
                <mat-option [value]="year">{{ year }}</mat-option>
              }
            </mat-select>
            @if (yearError()) {
              <mat-error>{{ yearError() }}</mat-error>
            }
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline">
          <mat-label>Grade</mat-label>
          <input matInput [value]="grade()" (input)="grade.set(read($event))" autocomplete="off" />
        </mat-form-field>

        @if (error()) {
          <p class="error" role="alert">{{ error() }}</p>
        }
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button matButton type="button" (click)="cancel()">Cancel</button>
      <button matButton="filled" type="button" [disabled]="saving()" (click)="save()">
        {{ saving() ? 'Saving…' : 'Save' }}
      </button>
    </mat-dialog-actions>
  `,
  styleUrl: './employment-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EducationDialogComponent {
  private readonly dialogRef =
    inject<MatDialogRef<EducationDialogComponent, boolean>>(MatDialogRef);
  private readonly educationService = inject(EducationService);

  protected readonly data = inject<EducationDialogData>(MAT_DIALOG_DATA);

  protected readonly years = yearOptions();
  protected readonly isEdit = this.data.education !== null;
  protected readonly read = valueOf;

  protected readonly institution = signal('');
  protected readonly degree = signal('');
  protected readonly field = signal('');
  protected readonly startYear = signal<number | null>(null);
  protected readonly endYear = signal<number | null>(null);
  protected readonly grade = signal('');

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly submitted = signal(false);

  protected readonly institutionError = computed(() =>
    this.submitted() && this.institution().trim().length === 0 ? 'An institution is needed.' : null,
  );

  protected readonly yearError = computed(() => {
    const start = this.startYear();
    const end = this.endYear();
    return start !== null && end !== null && end < start
      ? 'The end year is before the start year.'
      : null;
  });

  constructor() {
    const existing = this.data.education;
    if (existing) {
      this.institution.set(existing.institution);
      this.degree.set(existing.degree);
      this.field.set(existing.field);
      this.startYear.set(existing.startYear);
      this.endYear.set(existing.endYear);
      this.grade.set(existing.grade);
    }
  }

  protected cancel(): void {
    this.dialogRef.close(false);
  }

  protected async save(): Promise<void> {
    this.submitted.set(true);
    this.error.set(null);

    if (this.institution().trim().length === 0 || this.yearError() !== null) {
      return;
    }

    const input: EducationInput = {
      institution: this.institution(),
      degree: this.degree(),
      field: this.field(),
      startYear: this.startYear(),
      endYear: this.endYear(),
      grade: this.grade(),
      sortOrder: this.data.education?.sortOrder ?? this.data.nextSortOrder,
    };

    this.saving.set(true);
    try {
      const existing = this.data.education;
      if (existing) {
        await this.educationService.update(existing.id, input);
      } else {
        await this.educationService.create(input);
      }
      this.dialogRef.close(true);
    } catch (cause) {
      this.error.set(cause instanceof Error ? cause.message : 'Could not save the qualification.');
    } finally {
      this.saving.set(false);
    }
  }
}
