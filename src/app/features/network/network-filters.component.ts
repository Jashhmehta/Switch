import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  COMPANY_ORIGINS,
  COMPANY_STATUSES,
  COMPANY_STATUS_LABELS,
  CONTACT_SEARCH_STATUSES,
  CONTACT_SEARCH_LABELS,
  ENTRY_LEVEL_ANSWERS,
  HIRING_CHANNELS,
  HIRING_FREQUENCIES,
  humanise,
  REMOTE_POLICIES,
  ROLE_FAMILIES,
  type NetworkFilters,
} from '../../core/models/network.model';

interface Option {
  readonly value: string;
  readonly label: string;
}

/** Every dropdown opens with All, so a filter is never a trap. */
function options(values: readonly string[]): Option[] {
  return [{ value: 'all', label: 'All' }, ...values.map((v) => ({ value: v, label: humanise(v) }))];
}

@Component({
  selector: 'app-network-filters',
  imports: [MatFormFieldModule, MatInputModule, MatSelectModule],
  templateUrl: './network-filters.component.html',
  styleUrl: './network-filters.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NetworkFiltersComponent {
  readonly filters = input.required<NetworkFilters>();
  /** The cities actually present in india_locations, not a fixed list. */
  readonly locations = input<string[]>([]);
  readonly filtersChange = output<Partial<NetworkFilters>>();

  protected readonly marketOptions: Option[] = [
    { value: 'all', label: 'All' },
    { value: 'india', label: 'India' },
    { value: 'uae', label: 'UAE' },
  ];

  protected readonly intensityOptions: Option[] = [
    { value: 'all', label: 'All' },
    { value: '1', label: 'Tier 1' },
    { value: '2', label: 'Tier 2' },
    { value: '3', label: 'Tier 3' },
    // Never assessed, which is not the same as a low tier.
    { value: 'unrated', label: 'Unrated' },
  ];

  protected readonly originOptions = options(COMPANY_ORIGINS);
  protected readonly frequencyOptions = options(HIRING_FREQUENCIES);
  protected readonly channelOptions = options(HIRING_CHANNELS);
  protected readonly remoteOptions = options(REMOTE_POLICIES);
  protected readonly entryOptions = options(ENTRY_LEVEL_ANSWERS);
  protected readonly familyOptions = options(ROLE_FAMILIES);

  protected readonly statusOptions: Option[] = [
    { value: 'all', label: 'All' },
    ...COMPANY_STATUSES.map((v) => ({ value: v, label: COMPANY_STATUS_LABELS[v] })),
  ];

  protected readonly searchStatusOptions: Option[] = [
    { value: 'all', label: 'All' },
    ...CONTACT_SEARCH_STATUSES.map((v) => ({ value: v, label: CONTACT_SEARCH_LABELS[v] })),
  ];

  protected readonly locationOptions = computed<Option[]>(() => [
    { value: 'all', label: 'All' },
    ...this.locations().map((city) => ({ value: city, label: city })),
  ]);

  protected emit(change: Partial<NetworkFilters>): void {
    this.filtersChange.emit(change);
  }

  /**
   * No debounce: the rows are already loaded and the search runs over them,
   * so a keystroke costs a filter pass over 164 objects, not a request.
   */
  protected onSearch(event: Event): void {
    this.emit({ search: (event.target as HTMLInputElement).value });
  }
}
