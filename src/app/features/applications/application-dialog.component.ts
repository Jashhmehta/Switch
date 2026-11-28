import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  APPLICATION_STATUS_LABELS,
  FOLLOW_UP_INTERVAL_DAYS,
  type ApplicationInput,
  type ApplicationStatus,
} from '../../core/models/application.model';
import { ApplicationsService } from '../../core/services/applications.service';
import { dateFromIso, isoPlusDays, toIsoDate, todayIso } from '../../core/utils/date.util';

export interface ApplicationDialogData {
  jobId: string;
  company: string;
  roleTitle: string;
  isEdit: boolean;
}

@Component({
  selector: 'app-application-dialog',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './application-dialog.component.html',
  styleUrl: './application-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApplicationDialogComponent {
  private readonly dialogRef =
    inject<MatDialogRef<ApplicationDialogComponent, boolean>>(MatDialogRef);
  private readonly applications = inject(ApplicationsService);

  protected readonly data = inject<ApplicationDialogData>(MAT_DIALOG_DATA);

  protected readonly statusOptions = (
    Object.keys(APPLICATION_STATUS_LABELS) as ApplicationStatus[]
  ).map((value) => ({ value, label: APPLICATION_STATUS_LABELS[value] }));

  protected readonly status = signal<ApplicationStatus>('applied');
  protected readonly appliedDate = signal<Date | null>(dateFromIso(todayIso()));
  protected readonly followUpDate = signal<Date | null>(
    dateFromIso(isoPlusDays(todayIso(), FOLLOW_UP_INTERVAL_DAYS)),
  );
  protected readonly recruiterName = signal('');
  protected readonly recruiterEmail = signal('');
  protected readonly notes = signal('');

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    if (this.data.isEdit) {
      void this.loadExisting();
    }
  }

  /** Recruiter details and notes are not on v_jobs, so the row is read here. */
  private async loadExisting(): Promise<void> {
    this.loading.set(true);
    try {
      const existing = await this.applications.getForJob(this.data.jobId);
      if (existing) {
        this.status.set(existing.status);
        this.appliedDate.set(dateFromIso(existing.appliedAt));
        this.followUpDate.set(dateFromIso(existing.nextFollowUpAt));
        this.recruiterName.set(existing.recruiterName ?? '');
        this.recruiterEmail.set(existing.recruiterEmail ?? '');
        this.notes.set(existing.notes ?? '');
        this.followUpTouched = existing.nextFollowUpAt !== null;
      }
    } catch (cause) {
      this.error.set(
        cause instanceof Error ? cause.message : 'Could not load the saved application.',
      );
    } finally {
      this.loading.set(false);
    }
  }

  /** Moving the applied date drags an untouched follow up along with it. */
  private followUpTouched = false;

  protected valueOf(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected onAppliedDateChange(value: Date | null): void {
    this.appliedDate.set(value);
    if (!this.followUpTouched && value) {
      this.followUpDate.set(dateFromIso(isoPlusDays(toIsoDate(value), FOLLOW_UP_INTERVAL_DAYS)));
    }
  }

  protected cancel(): void {
    this.dialogRef.close(false);
  }

  protected async save(): Promise<void> {
    const applied = this.appliedDate();
    if (!applied) {
      this.error.set('An applied date is needed.');
      return;
    }
    this.saving.set(true);
    this.error.set(null);

    const followUp = this.followUpDate();
    const input: ApplicationInput = {
      status: this.status(),
      appliedAt: toIsoDate(applied),
      recruiterName: this.trimmed(this.recruiterName()),
      recruiterEmail: this.trimmed(this.recruiterEmail()),
      nextFollowUpAt: followUp ? toIsoDate(followUp) : null,
      notes: this.trimmed(this.notes()),
    };

    try {
      await this.applications.upsert(this.data.jobId, input);
      this.dialogRef.close(true);
    } catch (cause) {
      this.error.set(cause instanceof Error ? cause.message : 'Could not save the application.');
    } finally {
      this.saving.set(false);
    }
  }

  private trimmed(value: string): string | null {
    const trimmed = value.trim();
    return trimmed.length === 0 ? null : trimmed;
  }
}
