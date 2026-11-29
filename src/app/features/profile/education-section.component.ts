import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import type { Education } from '../../core/models/profile.model';
import { EducationService } from '../../core/services/education.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { EducationDialogComponent } from './education-dialog.component';

interface Card {
  row: Education;
  subtitle: string;
  years: string;
}

@Component({
  selector: 'app-education-section',
  imports: [MatButtonModule, MatIconModule, EmptyStateComponent],
  template: `
    <div class="actions-row">
      <button matButton="filled" type="button" (click)="add()">
        <mat-icon aria-hidden="true">add</mat-icon>
        Add qualification
      </button>
    </div>

    @if (rows().length === 0) {
      <app-empty-state icon="school" message="No education added yet." />
    } @else {
      <ul class="entries">
        @for (card of cards(); track card.row.id) {
          <li class="entry">
            <div class="detail">
              <p class="line-1">{{ card.row.institution }}</p>
              @if (card.subtitle) {
                <p class="line-2">{{ card.subtitle }}</p>
              }
              @if (card.years) {
                <p class="line-3">{{ card.years }}</p>
              }
            </div>
            <div class="entry-actions">
              <button
                matIconButton
                type="button"
                [attr.aria-label]="'Edit ' + card.row.institution"
                (click)="edit(card.row)"
              >
                <mat-icon>edit</mat-icon>
              </button>
              <button
                matIconButton
                type="button"
                [attr.aria-label]="'Delete ' + card.row.institution"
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
export class EducationSectionComponent {
  private readonly dialog = inject(MatDialog);
  private readonly educationService = inject(EducationService);
  private readonly toast = inject(ToastService);

  readonly rows = input.required<readonly Education[]>();
  readonly changed = output<void>();

  protected readonly cards = computed<Card[]>(() =>
    this.rows().map((row) => ({
      row,
      subtitle: [row.degree, row.field].filter(Boolean).join(', '),
      years: [[row.startYear, row.endYear].filter((year) => year !== null).join(' – '), row.grade]
        .filter(Boolean)
        .join(' · '),
    })),
  );

  protected add(): void {
    this.open(null);
  }

  protected edit(row: Education): void {
    this.open(row);
  }

  private open(education: Education | null): void {
    const ref = this.dialog.open(EducationDialogComponent, {
      data: { education, nextSortOrder: this.rows().length },
      autoFocus: 'first-tabbable',
      maxHeight: '90vh',
    });
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.toast.info(education ? 'Qualification saved.' : 'Qualification added.');
        this.changed.emit();
      }
    });
  }

  protected remove(row: Education): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete this qualification?',
        message: `${row.institution} will be deleted. This cannot be undone.`,
        confirmLabel: 'Delete qualification',
      },
    });
    ref.afterClosed().subscribe(async (confirmed) => {
      if (!confirmed) return;
      try {
        await this.educationService.remove(row.id);
        this.toast.info('Qualification deleted.');
        this.changed.emit();
      } catch {
        // Already surfaced through the toast.
      }
    });
  }
}
