import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
} from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import type {
  FoundBy,
  FreshnessWindow,
  JobFilters,
  JobSort,
  JobSource,
  MinScore,
  RoleTrack,
  StatusFilter,
} from '../../core/models/job.model';

interface Option<T> {
  readonly value: T;
  readonly label: string;
}

const SEARCH_DEBOUNCE_MS = 300;

@Component({
  selector: 'app-job-filters',
  imports: [MatFormFieldModule, MatInputModule, MatSelectModule],
  templateUrl: './job-filters.component.html',
  styleUrl: './job-filters.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobFiltersComponent {
  readonly filters = input.required<JobFilters>();
  readonly filtersChange = output<Partial<JobFilters>>();

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.searchTimer !== null) {
        clearTimeout(this.searchTimer);
      }
    });
  }

  protected readonly trackOptions: readonly Option<RoleTrack | 'all'>[] = [
    { value: 'all', label: 'All' },
    { value: 'SE', label: 'Solution Engineer' },
    { value: 'BA', label: 'Business Analyst' },
  ];

  protected readonly freshnessOptions: readonly Option<FreshnessWindow>[] = [
    { value: 'any', label: 'Any' },
    { value: '1', label: 'Last 24 hours' },
    { value: '3', label: 'Last 3 days' },
    { value: '7', label: 'Last 7 days' },
    { value: '14', label: 'Last 14 days' },
  ];

  protected readonly scoreOptions: readonly Option<MinScore>[] = [
    { value: 'any', label: 'Any' },
    { value: '60', label: '60 and up' },
    { value: '70', label: '70 and up' },
    { value: '75', label: '75 and up' },
  ];

  protected readonly statusOptions: readonly Option<StatusFilter>[] = [
    { value: 'all', label: 'All' },
    { value: 'not_applied', label: 'Not applied' },
    { value: 'applied', label: 'Applied' },
    { value: 'active', label: 'Any active status' },
  ];

  protected readonly sourceOptions: readonly Option<JobSource | 'all'>[] = [
    { value: 'all', label: 'All' },
    { value: 'routine', label: 'Routine' },
    { value: 'manual', label: 'Manual' },
    { value: 'muse', label: 'Muse' },
    { value: 'naukri', label: 'Naukri' },
  ];

  protected readonly foundByOptions: readonly Option<FoundBy | 'all'>[] = [
    { value: 'all', label: 'All' },
    { value: 'claude', label: 'Claude' },
    { value: 'muse', label: 'Muse' },
  ];

  protected readonly sortOptions: readonly Option<JobSort>[] = [
    { value: 'posted', label: 'Newest posted' },
    { value: 'score', label: 'Highest score' },
    { value: 'captured', label: 'Recently captured' },
  ];

  protected emit(change: Partial<JobFilters>): void {
    this.filtersChange.emit(change);
  }

  /** Debounced so typing does not fire a query per keystroke. */
  protected onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (this.searchTimer !== null) {
      clearTimeout(this.searchTimer);
    }
    this.searchTimer = setTimeout(() => {
      this.searchTimer = null;
      this.emit({ search: value });
    }, SEARCH_DEBOUNCE_MS);
  }
}
