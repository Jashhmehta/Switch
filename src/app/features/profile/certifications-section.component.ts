import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import type { Certification } from '../../core/models/profile.model';
import { CertificationsService } from '../../core/services/certifications.service';
import { ToastService } from '../../core/services/toast.service';
import { formatDate } from '../../core/utils/date.util';
import { ConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { CertificationDialogComponent } from './certification-dialog.component';

interface Card {
  row: Certification;
  meta: string;
}

@Component({
  selector: 'app-certifications-section',
  imports: [MatButtonModule, MatIconModule, EmptyStateComponent],
  template: `
    <div class="actions-row">
      <button matButton="filled" type="button" (click)="add()">
        <mat-icon aria-hidden="true">add</mat-icon>
        Add certification
      </button>
    </div>

    @if (rows().length === 0) {
      <app-empty-state
        icon="verified"
        message="No certifications yet. Resume generation will never claim one that is not listed here."
      />
    } @else {
      <ul class="entries">
        @for (card of cards(); track card.row.id) {
          <li class="entry">
            <div class="detail">
              <p class="line-1">{{ card.row.name }}</p>
              @if (card.meta) {
                <p class="line-2">{{ card.meta }}</p>
              }
              @if (card.row.credentialUrl) {
                <p class="line-3">
                  <a [href]="card.row.credentialUrl" target="_blank" rel="noopener noreferrer">
                    View credential
                  </a>
                </p>
              }
            </div>
            <div class="entry-actions">
              <button
                matIconButton
                type="button"
                [attr.aria-label]="'Edit ' + card.row.name"
                (click)="edit(card.row)"
              >
                <mat-icon>edit</mat-icon>
              </button>
              <button
                matIconButton
                type="button"
                [attr.aria-label]="'Delete ' + card.row.name"
                (click)="remove(card.row)"
              >
                <mat-icon>delete_outline</mat-icon>
              </button>
            </div>
          </li>
        }
      </ul>
    }
  `,
  styleUrl: './entry-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CertificationsSectionComponent {
  private readonly dialog = inject(MatDialog);
  private readonly certifications = inject(CertificationsService);
  private readonly toast = inject(ToastService);

  readonly rows = input.required<readonly Certification[]>();
  readonly changed = output<void>();

  protected readonly cards = computed<Card[]>(() =>
    this.rows().map((row) => ({
      row,
      meta: [
        row.issuer,
        row.issuedOn ? `Issued ${formatDate(row.issuedOn)}` : '',
        row.expiresOn ? `Expires ${formatDate(row.expiresOn)}` : '',
        row.credentialId,
      ]
        .filter(Boolean)
        .join(' · '),
    })),
  );

  protected add(): void {
    this.open(null);
  }

  protected edit(row: Certification): void {
    this.open(row);
  }

  private open(certification: Certification | null): void {
    const ref = this.dialog.open(CertificationDialogComponent, {
      data: { certification, nextSortOrder: this.rows().length },
      autoFocus: 'first-tabbable',
      maxHeight: '90vh',
    });
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.toast.info(certification ? 'Certification saved.' : 'Certification added.');
        this.changed.emit();
      }
    });
  }

  protected remove(row: Certification): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete this certification?',
        message: `${row.name} will be deleted. This cannot be undone.`,
        confirmLabel: 'Delete certification',
      },
    });
    ref.afterClosed().subscribe(async (confirmed) => {
      if (!confirmed) return;
      try {
        await this.certifications.remove(row.id);
        this.toast.info('Certification deleted.');
        this.changed.emit();
      } catch {
        // Already surfaced through the toast.
      }
    });
  }
}
