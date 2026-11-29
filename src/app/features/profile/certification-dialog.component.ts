import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import type { Certification, CertificationInput } from '../../core/models/profile.model';
import { CertificationsService } from '../../core/services/certifications.service';
import { dateFromIso, toIsoDate } from '../../core/utils/date.util';
import { valueOf } from '../../shared/list-ops';

export interface CertificationDialogData {
  certification: Certification | null;
  nextSortOrder: number;
}

@Component({
  selector: 'app-certification-dialog',
  imports: [
    MatButtonModule,
    MatDatepickerModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit certification' : 'Add certification' }}</h2>

    <mat-dialog-content>
      <form class="form" (submit)="$event.preventDefault()">
        <mat-form-field appearance="outline">
          <mat-label>Name</mat-label>
          <input
            matInput
            required
            [value]="name()"
            (input)="name.set(read($event))"
            autocomplete="off"
          />
          @if (nameError()) {
            <mat-error>{{ nameError() }}</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Issuer</mat-label>
          <input
            matInput
            [value]="issuer()"
            (input)="issuer.set(read($event))"
            autocomplete="off"
          />
        </mat-form-field>

        <div class="pair">
          <mat-form-field appearance="outline">
            <mat-label>Issued on</mat-label>
            <input
              matInput
              [matDatepicker]="issuedPicker"
              [value]="issuedOn()"
              (dateChange)="issuedOn.set($event.value)"
            />
            <mat-datepicker-toggle matIconSuffix [for]="issuedPicker" />
            <mat-datepicker #issuedPicker />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Expires on</mat-label>
            <input
              matInput
              [matDatepicker]="expiresPicker"
              [value]="expiresOn()"
              (dateChange)="expiresOn.set($event.value)"
            />
            <mat-datepicker-toggle matIconSuffix [for]="expiresPicker" />
            <mat-datepicker #expiresPicker />
            @if (dateError()) {
              <mat-error>{{ dateError() }}</mat-error>
            }
          </mat-form-field>
        </div>

        <div class="pair">
          <mat-form-field appearance="outline">
            <mat-label>Credential ID</mat-label>
            <input
              matInput
              [value]="credentialId()"
              (input)="credentialId.set(read($event))"
              autocomplete="off"
            />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Credential URL</mat-label>
            <input
              matInput
              type="url"
              [value]="credentialUrl()"
              (input)="credentialUrl.set(read($event))"
              autocomplete="off"
            />
          </mat-form-field>
        </div>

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
export class CertificationDialogComponent {
  private readonly dialogRef =
    inject<MatDialogRef<CertificationDialogComponent, boolean>>(MatDialogRef);
  private readonly certifications = inject(CertificationsService);

  protected readonly data = inject<CertificationDialogData>(MAT_DIALOG_DATA);

  protected readonly isEdit = this.data.certification !== null;
  protected readonly read = valueOf;

  protected readonly name = signal('');
  protected readonly issuer = signal('');
  protected readonly issuedOn = signal<Date | null>(null);
  protected readonly expiresOn = signal<Date | null>(null);
  protected readonly credentialId = signal('');
  protected readonly credentialUrl = signal('');

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly submitted = signal(false);

  protected readonly nameError = computed(() =>
    this.submitted() && this.name().trim().length === 0 ? 'A name is needed.' : null,
  );

  protected readonly dateError = computed(() => {
    const issued = this.issuedOn();
    const expires = this.expiresOn();
    return issued && expires && expires < issued
      ? 'The expiry date is before the issue date.'
      : null;
  });

  constructor() {
    const existing = this.data.certification;
    if (existing) {
      this.name.set(existing.name);
      this.issuer.set(existing.issuer);
      this.issuedOn.set(dateFromIso(existing.issuedOn));
      this.expiresOn.set(dateFromIso(existing.expiresOn));
      this.credentialId.set(existing.credentialId);
      this.credentialUrl.set(existing.credentialUrl);
    }
  }

  protected cancel(): void {
    this.dialogRef.close(false);
  }

  protected async save(): Promise<void> {
    this.submitted.set(true);
    this.error.set(null);

    if (this.name().trim().length === 0 || this.dateError() !== null) {
      return;
    }

    const issued = this.issuedOn();
    const expires = this.expiresOn();
    const input: CertificationInput = {
      name: this.name(),
      issuer: this.issuer(),
      issuedOn: issued ? toIsoDate(issued) : null,
      expiresOn: expires ? toIsoDate(expires) : null,
      credentialId: this.credentialId(),
      credentialUrl: this.credentialUrl(),
      sortOrder: this.data.certification?.sortOrder ?? this.data.nextSortOrder,
    };

    this.saving.set(true);
    try {
      const existing = this.data.certification;
      if (existing) {
        await this.certifications.update(existing.id, input);
      } else {
        await this.certifications.create(input);
      }
      this.dialogRef.close(true);
    } catch (cause) {
      this.error.set(cause instanceof Error ? cause.message : 'Could not save the certification.');
    } finally {
      this.saving.set(false);
    }
  }
}
