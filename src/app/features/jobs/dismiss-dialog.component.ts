import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TextFieldModule } from '@angular/cdk/text-field';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  DISMISSAL_REASONS,
  REASON_DETAIL_MAX,
  REASON_REQUIRING_DETAIL,
} from '../../core/dismissal-reasons';
import { valueOf } from '../../shared/list-ops';

/** What the dialog collects. The page does the writing. */
export interface DismissDialogResult {
  readonly code: string;
  readonly detail: string | null;
}

/**
 * The reason is the point of dismissing, not a courtesy: it is the signal the
 * sweep prompts are rewritten from, so it is required rather than offered
 * afterwards.
 */
@Component({
  selector: 'app-dismiss-dialog',
  imports: [
    TextFieldModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './dismiss-dialog.component.html',
  styleUrl: './dismiss-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DismissDialogComponent {
  private readonly dialogRef =
    inject<MatDialogRef<DismissDialogComponent, DismissDialogResult | null>>(MatDialogRef);

  protected readonly reasons = DISMISSAL_REASONS;
  protected readonly maxDetail = REASON_DETAIL_MAX;
  protected readonly read = valueOf;

  protected readonly code = signal<string | null>(null);
  protected readonly detail = signal('');

  /** "Other" with nothing written says nothing at all, so it is mandatory. */
  protected readonly detailRequired = computed(() => this.code() === REASON_REQUIRING_DETAIL);

  protected readonly canConfirm = computed(() => {
    if (this.code() === null) return false;
    return !this.detailRequired() || this.detail().trim().length > 0;
  });

  protected confirm(): void {
    const code = this.code();
    if (!code || !this.canConfirm()) return;
    const detail = this.detail().trim();
    this.dialogRef.close({ code, detail: detail.length > 0 ? detail : null });
  }
}
