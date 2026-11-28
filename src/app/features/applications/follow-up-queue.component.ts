import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import type { Job } from '../../core/models/job.model';
import { daysSinceIso } from '../../core/utils/date.util';

export interface FollowUpAction {
  applicationId: string;
  kind: 'followed_up' | 'no_response';
}

/**
 * Applied, no movement, a week gone. Hidden entirely when the queue is empty,
 * so a clear queue costs no space at the top of the page.
 */
@Component({
  selector: 'app-follow-up-queue',
  imports: [RouterLink, MatButtonModule],
  template: `
    <section class="card">
      <h2 class="card-title">Needs chasing</h2>
      <ul class="queue">
        @for (item of items(); track item.job.id) {
          <li class="row">
            <span class="who">
              <a class="company" [routerLink]="['/jobs', item.job.id]">{{ item.job.company }}</a>
              <span class="role t-secondary">{{ item.job.roleTitle }}</span>
            </span>
            <span class="age t-secondary">{{ item.age }}</span>
            <span class="actions">
              <button
                mat-stroked-button
                type="button"
                [disabled]="busyId() === item.applicationId"
                (click)="act(item.applicationId, 'followed_up')"
              >
                Mark followed up
              </button>
              <button
                mat-stroked-button
                type="button"
                [disabled]="busyId() === item.applicationId"
                (click)="act(item.applicationId, 'no_response')"
              >
                No response
              </button>
            </span>
          </li>
        }
      </ul>
    </section>
  `,
  styles: `
    .queue {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-2) var(--space-3);
      padding: var(--space-3) 0;
      border-bottom: 1px solid var(--border);
    }
    .row:last-child {
      border-bottom: none;
    }
    .who {
      display: flex;
      flex-direction: column;
      min-width: 0;
      flex: 1 1 200px;
    }
    .company {
      font-weight: 600;
      color: inherit;
      text-decoration: none;
    }
    .company:hover {
      text-decoration: underline;
    }
    .age {
      flex: none;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
      margin-left: auto;
    }
    @media (max-width: 600px) {
      .actions {
        margin-left: 0;
        width: 100%;
      }
      .actions button {
        flex: 1 1 auto;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FollowUpQueueComponent {
  readonly jobs = input.required<Job[]>();
  readonly busyId = input<string | null>(null);
  readonly action = output<FollowUpAction>();

  protected readonly items = computed(() =>
    this.jobs()
      .filter((job) => job.applicationId !== null)
      .map((job) => ({
        job,
        applicationId: job.applicationId ?? '',
        age: this.ageLabel(daysSinceIso(job.appliedAt)),
      })),
  );

  private ageLabel(days: number | null): string {
    if (days === null) {
      return 'Applied date not stated';
    }
    if (days === 0) {
      return 'Applied today';
    }
    if (days === 1) {
      return 'Applied yesterday';
    }
    return `Applied ${days} days ago`;
  }

  protected act(applicationId: string, kind: FollowUpAction['kind']): void {
    this.action.emit({ applicationId, kind });
  }
}
