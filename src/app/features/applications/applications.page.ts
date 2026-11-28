import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import {
  APPLICATION_STATUS_LABELS,
  type ApplicationRow,
  type ApplicationStatus,
} from '../../core/models/application.model';
import {
  JOB_SOURCE_LABELS,
  ROLE_TRACK_LABELS,
  type Job,
  type RoleTrack,
} from '../../core/models/job.model';
import { ApplicationsService } from '../../core/services/applications.service';
import { ToastService } from '../../core/services/toast.service';
import { daysSinceIso, formatDate } from '../../core/utils/date.util';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';
import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { FollowUpQueueComponent, type FollowUpAction } from './follow-up-queue.component';

type SortKey = 'applied' | 'days';

@Component({
  selector: 'app-applications-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    PageHeaderComponent,
    EmptyStateComponent,
    SkeletonComponent,
    FollowUpQueueComponent,
  ],
  templateUrl: './applications.page.html',
  styleUrl: './applications.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApplicationsPage {
  private readonly applications = inject(ApplicationsService);
  private readonly toast = inject(ToastService);

  protected readonly rows = signal<ApplicationRow[]>([]);
  protected readonly queue = signal<Job[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busyId = signal<string | null>(null);

  // Applied date descending, as the spec's default.
  protected readonly sortKey = signal<SortKey>('applied');
  protected readonly ascending = signal(false);

  protected readonly statusOptions = (
    Object.keys(APPLICATION_STATUS_LABELS) as ApplicationStatus[]
  ).map((value) => ({ value, label: APPLICATION_STATUS_LABELS[value] }));

  private readonly reloadToken = signal(0);

  constructor() {
    effect(() => {
      this.reloadToken();
      void this.load();
    });
  }

  /**
   * Applied date and days since are the same ordering seen from either end, so
   * one comparator serves both and the direction is simply inverted.
   */
  protected readonly sortedRows = computed(() => {
    const rows = [...this.rows()];
    const direction = this.ascending() ? 1 : -1;
    const flip = this.sortKey() === 'days' ? -1 : 1;
    return rows.sort((a, b) => a.appliedAt.localeCompare(b.appliedAt) * direction * flip);
  });

  private async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const [rows, queue] = await Promise.all([
        this.applications.list(),
        this.applications.followUpQueue(),
      ]);
      this.rows.set(rows);
      this.queue.set(queue);
    } catch (cause) {
      this.rows.set([]);
      this.queue.set([]);
      this.error.set(
        cause instanceof Error
          ? cause.message
          : 'Could not load applications. Check the connection and try again.',
      );
    } finally {
      this.loading.set(false);
    }
  }

  protected reload(): void {
    this.reloadToken.update((n) => n + 1);
  }

  protected sortBy(key: SortKey): void {
    if (this.sortKey() === key) {
      this.ascending.update((value) => !value);
      return;
    }
    this.sortKey.set(key);
    this.ascending.set(false);
  }

  protected arrowFor(key: SortKey): string {
    if (this.sortKey() !== key) {
      return '';
    }
    return this.ascending() ? '▲' : '▼';
  }

  protected async changeStatus(applicationId: string, status: ApplicationStatus): Promise<void> {
    this.busyId.set(applicationId);
    try {
      await this.applications.updateStatus(applicationId, status);
      this.reload();
    } catch {
      // updateStatus has already surfaced the failure through the toast.
    } finally {
      this.busyId.set(null);
    }
  }

  protected async onQueueAction(action: FollowUpAction): Promise<void> {
    this.busyId.set(action.applicationId);
    try {
      if (action.kind === 'followed_up') {
        await this.applications.markFollowedUp(action.applicationId);
        this.toast.info('Follow up recorded, next chase in a week.');
      } else {
        await this.applications.updateStatus(action.applicationId, 'rejected');
      }
      this.reload();
    } catch {
      // The service has already surfaced the failure through the toast.
    } finally {
      this.busyId.set(null);
    }
  }

  protected trackLabel(track: RoleTrack): string {
    return ROLE_TRACK_LABELS[track];
  }

  protected sourceLabel(row: ApplicationRow): string {
    return row.sourceSite ?? JOB_SOURCE_LABELS[row.source];
  }

  protected formatted(iso: string): string {
    return formatDate(iso);
  }

  protected daysSince(iso: string): string {
    const days = daysSinceIso(iso);
    return days === null ? 'Not stated' : String(days);
  }
}
