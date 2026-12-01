import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  APPLICATION_STATUS_LABELS,
  type ApplicationStatus,
} from '../../core/models/application.model';
import {
  emptyManualJob,
  MANUAL_SOURCE_SITES,
  ROLE_TRACK_LABELS,
  WORK_MODES,
  type ManualJobInput,
  type ManualJobResult,
  type RoleTrack,
} from '../../core/models/job.model';
import { ManualJobService } from '../../core/services/manual-job.service';
import { dateFromIso, toIsoDate, todayIso } from '../../core/utils/date.util';
import { valueOf } from '../../shared/list-ops';

/** Closed with the new job's id, or with a duplicate the user can open. */
export type AddJobDialogResult = ManualJobResult | null;

@Component({
  selector: 'app-add-job-dialog',
  imports: [
    MatButtonModule,
    MatDatepickerModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './add-job-dialog.component.html',
  styleUrl: './add-job-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddJobDialogComponent {
  private readonly dialogRef =
    inject<MatDialogRef<AddJobDialogComponent, AddJobDialogResult>>(MatDialogRef);
  private readonly manualJobs = inject(ManualJobService);

  protected readonly sourceSites = MANUAL_SOURCE_SITES;
  protected readonly workModes = WORK_MODES;
  protected readonly read = valueOf;

  protected readonly trackOptions = (Object.keys(ROLE_TRACK_LABELS) as RoleTrack[]).map(
    (value) => ({ value, label: ROLE_TRACK_LABELS[value] }),
  );

  protected readonly statusOptions = (
    Object.keys(APPLICATION_STATUS_LABELS) as ApplicationStatus[]
  ).map((value) => ({ value, label: APPLICATION_STATUS_LABELS[value] }));

  protected readonly form = signal<ManualJobInput>(emptyManualJob(todayIso()));
  protected readonly appliedDate = signal<Date | null>(dateFromIso(todayIso()));
  protected readonly postedDate = signal<Date | null>(null);

  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null);

  /** A duplicate is an outcome worth showing, not a failure. */
  protected readonly duplicate = signal<ManualJobResult | null>(null);

  protected readonly companyError = computed(() =>
    this.submitted() && this.form().company.trim().length === 0 ? 'A company is needed.' : null,
  );
  protected readonly roleError = computed(() =>
    this.submitted() && this.form().roleTitle.trim().length === 0
      ? 'A role title is needed.'
      : null,
  );

  protected readonly duplicateMessage = computed(() => {
    const found = this.duplicate();
    if (!found) return null;
    const where = found.existingSourceSite
      ? `${found.existingSourceSite} ${found.existingSource ?? ''}`.trim()
      : (found.existingSource ?? 'earlier');
    return `You already have this from the ${where} sweep.`;
  });

  protected patch(change: Partial<ManualJobInput>): void {
    this.form.update((current) => ({ ...current, ...change }));
    // Any edit means the user is no longer looking at the duplicate they hit.
    if (this.duplicate()) this.duplicate.set(null);
  }

  protected onAppliedDate(value: Date | null): void {
    this.appliedDate.set(value);
    if (value) this.patch({ appliedAt: toIsoDate(value) });
  }

  protected onPostedDate(value: Date | null): void {
    this.postedDate.set(value);
    this.patch({ postedAt: value ? toIsoDate(value) : null });
  }

  protected cancel(): void {
    this.dialogRef.close(null);
  }

  /** Offered when the job turned out to already exist. */
  protected openExisting(): void {
    this.dialogRef.close(this.duplicate());
  }

  protected async save(): Promise<void> {
    this.submitted.set(true);
    this.error.set(null);

    const input = this.form();
    if (input.company.trim().length === 0 || input.roleTitle.trim().length === 0) {
      return;
    }

    this.saving.set(true);
    try {
      const result = await this.manualJobs.add(input);
      if (result.isDuplicate) {
        // Not an error: the job is already here, so offer the one that exists
        // rather than making the user work out what went wrong.
        this.duplicate.set(result);
        return;
      }
      this.dialogRef.close(result);
    } catch (cause) {
      this.error.set(cause instanceof Error ? cause.message : 'Could not add this job.');
    } finally {
      this.saving.set(false);
    }
  }
}
