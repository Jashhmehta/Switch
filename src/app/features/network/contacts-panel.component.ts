import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import {
  CONTACT_SEARCH_LABELS,
  humanise,
  NOT_RECORDED,
  OUTREACH_STATUSES,
  OUTREACH_STATUS_LABELS,
  showText,
  showValue,
  type Contact,
  type ContactSearchStatus,
} from '../../core/models/network.model';
import { NetworkService } from '../../core/services/network.service';
import { formatDate } from '../../core/utils/date.util';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';

/**
 * The people at one company.
 *
 * Empty for all 164 companies today: Muse has not started looking. That is a
 * state worth showing deliberately — the company's own contacts_search_status
 * beside a sentence saying so — rather than a spinner that never resolves or
 * a blank panel that reads as a bug.
 *
 * Everything below the empty state is written for rows that do not exist yet,
 * so the panel does not need rewriting when they arrive.
 */
@Component({
  selector: 'app-contacts-panel',
  imports: [MatFormFieldModule, MatSelectModule, EmptyStateComponent],
  templateUrl: './contacts-panel.component.html',
  styleUrl: './contacts-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactsPanelComponent {
  private readonly network = inject(NetworkService);

  readonly contacts = input.required<Contact[]>();
  readonly loading = input(false);
  readonly searchStatus = input<string | null>(null);
  readonly searchedAt = input<string | null>(null);

  protected readonly busyId = signal<string | null>(null);

  protected readonly notRecorded = NOT_RECORDED;
  protected readonly showText = showText;
  protected readonly showValue = showValue;
  protected readonly formatted = formatDate;

  protected readonly outreachOptions = OUTREACH_STATUSES.map((value) => ({
    value,
    label: OUTREACH_STATUS_LABELS[value],
  }));

  /** The stored search status, in words, with an honest fallback. */
  protected searchStatusLabel(): string {
    const status = this.searchStatus();
    if (status === null) {
      return 'No contact search recorded';
    }
    const known = CONTACT_SEARCH_LABELS[status as ContactSearchStatus];
    return known ?? humanise(status);
  }

  protected async changeOutreach(contact: Contact, status: string): Promise<void> {
    this.busyId.set(contact.id);
    try {
      await this.network.setOutreachStatus(contact, status);
    } catch {
      // setOutreachStatus has already surfaced the failure through the toast.
    } finally {
      this.busyId.set(null);
    }
  }
}
