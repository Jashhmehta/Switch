import { CdkDrag, CdkDragDrop, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import type { Employment } from '../../core/models/profile.model';
import { EmploymentService } from '../../core/services/employment.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { EmploymentDialogComponent } from './employment-dialog.component';
import { calculateExperience, formatExperience } from './experience.util';
import { formatMonthYear } from './month-year.util';

interface Card {
  row: Employment;
  /** `Full-time · Mumbai, India · Hybrid`, with blanks left out. */
  meta: string;
  /** `Jan 2025 – Present · 1y 11m` */
  dates: string;
}

@Component({
  selector: 'app-experience-section',
  imports: [CdkDrag, CdkDropList, MatButtonModule, MatIconModule, EmptyStateComponent],
  template: `
    <div class="actions-row">
      <button matButton="filled" type="button" (click)="add()">
        <mat-icon aria-hidden="true">add</mat-icon>
        Add role
      </button>
    </div>

    @if (rows().length === 0) {
      <app-empty-state
        icon="work_outline"
        message="No roles yet. Add one and the experience figure in the header starts counting."
      />
    } @else {
      <ul class="entries" cdkDropList (cdkDropListDropped)="drop($event)">
        @for (card of cards(); track card.row.id) {
          <li class="entry" cdkDrag>
            <button
              type="button"
              class="handle"
              cdkDragHandle
              [attr.aria-label]="'Reorder ' + card.row.title"
            >
              <mat-icon aria-hidden="true">drag_indicator</mat-icon>
            </button>

            <div class="detail">
              <p class="line-1">{{ card.row.title }} · {{ card.row.company }}</p>
              <p class="line-2">{{ card.meta }}</p>
              <p class="line-3">{{ card.dates }}</p>
              @if (!card.row.countsTowardExperience) {
                <p class="excluded">Not counted toward total experience</p>
              }
            </div>

            <div class="entry-actions">
              <button
                matIconButton
                type="button"
                [attr.aria-label]="'Edit ' + card.row.title"
                (click)="edit(card.row)"
              >
                <mat-icon>edit</mat-icon>
              </button>
              <button
                matIconButton
                type="button"
                [attr.aria-label]="'Delete ' + card.row.title"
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
export class ExperienceSectionComponent {
  private readonly dialog = inject(MatDialog);
  private readonly employmentService = inject(EmploymentService);
  private readonly toast = inject(ToastService);

  readonly rows = input.required<readonly Employment[]>();
  readonly changed = output<void>();

  protected readonly cards = computed<Card[]>(() =>
    this.rows().map((row) => ({
      row,
      meta: [row.employmentType, row.location, row.workMode].filter(Boolean).join(' · '),
      dates: this.datesOf(row),
    })),
  );

  private datesOf(row: Employment): string {
    const start = formatMonthYear(row.startDate);
    const end = row.isCurrent ? 'Present' : formatMonthYear(row.endDate);
    const duration = formatExperience(
      calculateExperience([
        {
          startDate: row.startDate,
          endDate: row.endDate,
          isCurrent: row.isCurrent,
          // The single role's own length, whatever its flag says about the total.
          countsTowardExperience: true,
        },
      ]),
    );
    const range = end ? `${start} – ${end}` : start;
    return duration === '0m' ? range : `${range} · ${duration}`;
  }

  protected add(): void {
    this.open(null);
  }

  protected edit(row: Employment): void {
    this.open(row);
  }

  private open(employment: Employment | null): void {
    const ref = this.dialog.open(EmploymentDialogComponent, {
      data: { employment, nextSortOrder: this.rows().length },
      autoFocus: 'first-tabbable',
      maxHeight: '90vh',
    });
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.toast.info(employment ? 'Role saved.' : 'Role added.');
        this.changed.emit();
      }
    });
  }

  protected remove(row: Employment): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete this role?',
        message: `${row.title} at ${row.company} will be deleted. This cannot be undone.`,
        confirmLabel: 'Delete role',
      },
    });
    ref.afterClosed().subscribe(async (confirmed) => {
      if (!confirmed) return;
      try {
        await this.employmentService.remove(row.id);
        this.toast.info('Role deleted.');
        this.changed.emit();
      } catch {
        // The service has already surfaced the failure through the toast.
      }
    });
  }

  protected async drop(event: CdkDragDrop<unknown>): Promise<void> {
    if (event.previousIndex === event.currentIndex) return;
    const ids = this.rows().map((row) => row.id);
    moveItemInArray(ids, event.previousIndex, event.currentIndex);
    try {
      await this.employmentService.reorder(ids);
      this.toast.info('Order saved.');
      this.changed.emit();
    } catch {
      // Reload to put the list back the way the database has it.
      this.changed.emit();
    }
  }
}
