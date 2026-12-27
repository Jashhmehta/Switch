import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import {
  COMPANY_STATUSES,
  COMPANY_STATUS_LABELS,
  intensityLabel,
  marketLabel,
  noteLines,
  showList,
  showText,
  showValue,
  type Contact,
  type TargetCompany,
} from '../../core/models/network.model';
import { NetworkService } from '../../core/services/network.service';
import { ToastService } from '../../core/services/toast.service';
import { pageTitle } from '../../core/title.strategy';
import { formatDate } from '../../core/utils/date.util';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { FieldRowComponent } from '../../shared/ui/field-row.component';
import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { ContactsPanelComponent } from './contacts-panel.component';

@Component({
  selector: 'app-company-detail-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    EmptyStateComponent,
    FieldRowComponent,
    SkeletonComponent,
    ContactsPanelComponent,
  ],
  templateUrl: './company-detail.page.html',
  styleUrl: './company-detail.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompanyDetailPage {
  private readonly network = inject(NetworkService);
  private readonly title = inject(Title);
  private readonly toast = inject(ToastService);

  /** Bound from the route parameter by withComponentInputBinding. */
  readonly id = input.required<string>();

  protected readonly company = signal<TargetCompany | null>(null);
  protected readonly contacts = signal<Contact[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadingContacts = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly savingStatus = signal(false);

  protected readonly statusOptions = COMPANY_STATUSES.map((value) => ({
    value,
    label: COMPANY_STATUS_LABELS[value],
  }));

  protected readonly intensityLabel = intensityLabel;
  protected readonly marketLabel = marketLabel;
  protected readonly showText = showText;
  protected readonly showValue = showValue;
  protected readonly showList = showList;
  protected readonly formatted = formatDate;

  /** notes carries several " | " separated fragments; each gets a line. */
  protected readonly notes = computed(() => noteLines(this.company()?.notes ?? null));

  constructor() {
    effect(() => {
      const id = this.id();
      void this.load(id);
    });
  }

  private async load(id: string): Promise<void> {
    this.loading.set(true);
    this.loadingContacts.set(true);
    this.error.set(null);
    try {
      const company = await this.network.getCompany(id);
      this.company.set(company);
      if (company === null) {
        this.error.set('That company is not in the dictionary.');
        return;
      }
      this.title.setTitle(pageTitle(company.company));
    } catch (cause) {
      this.company.set(null);
      this.error.set(
        cause instanceof Error
          ? cause.message
          : 'Could not load the company. Check the connection and try again.',
      );
      return;
    } finally {
      this.loading.set(false);
    }

    // Contacts load after the company rather than beside it: the panel is
    // empty for every company today, and the page should not wait on it.
    try {
      this.contacts.set(await this.network.contactsFor(id));
    } catch {
      // Already surfaced through the toast; the panel shows its empty state.
      this.contacts.set([]);
    } finally {
      this.loadingContacts.set(false);
    }
  }

  protected async changeStatus(status: string): Promise<void> {
    const company = this.company();
    if (company === null) {
      return;
    }
    this.savingStatus.set(true);
    try {
      await this.network.setCompanyStatus(company.id, status);
      this.company.set({ ...company, status });
      this.toast.info('Status saved.');
    } catch {
      // setCompanyStatus has already surfaced the failure through the toast.
    } finally {
      this.savingStatus.set(false);
    }
  }
}
