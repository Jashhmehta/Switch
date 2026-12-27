import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import {
  isDefaultNetworkFilters,
  networkFiltersFromParams,
  paramsFromNetworkFilters,
} from '../../core/models/network-filters.params';
import {
  DEFAULT_NETWORK_FILTERS,
  intensityLabel,
  marketLabel,
  showList,
  showText,
  showValue,
  type NetworkFilters,
  type TargetCompany,
} from '../../core/models/network.model';
import { NetworkService, type NetworkSummary } from '../../core/services/network.service';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';
import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { StatTileComponent } from '../../shared/ui/stat-tile.component';
import { NetworkFiltersComponent } from './network-filters.component';

const EMPTY_SUMMARY: NetworkSummary = {
  total: 0,
  india: 0,
  uae: 0,
  tier1: 0,
  tier2: 0,
  tier3: 0,
  unrated: 0,
  searchPending: 0,
  contacts: 0,
  locations: [],
};

@Component({
  selector: 'app-network-page',
  imports: [
    RouterLink,
    MatButtonModule,
    PageHeaderComponent,
    NetworkFiltersComponent,
    EmptyStateComponent,
    SkeletonComponent,
    StatTileComponent,
  ],
  templateUrl: './network.page.html',
  styleUrl: './network.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NetworkPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly network = inject(NetworkService);

  /** The URL is the source of truth for the filter bar, as on Jobs. */
  private readonly queryParams = toSignal(this.route.queryParams.pipe(takeUntilDestroyed()), {
    initialValue: this.route.snapshot.queryParams,
  });

  protected readonly filters = computed<NetworkFilters>(() =>
    networkFiltersFromParams(this.queryParams()),
  );

  protected readonly companies = signal<TargetCompany[]>([]);
  protected readonly counts = signal<Map<string, number>>(new Map());
  protected readonly summary = signal<NetworkSummary>(EMPTY_SUMMARY);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly isDefault = computed(() => isDefaultNetworkFilters(this.filters()));

  protected readonly countLine = computed(() => {
    const shown = this.companies().length;
    const total = this.summary().total;
    const word = shown === 1 ? 'company' : 'companies';
    return shown === total ? `${shown} ${word}` : `${shown} of ${total} ${word}`;
  });

  /** The india/uae split, as one readable line under the total. */
  protected readonly marketSplit = computed(() => {
    const s = this.summary();
    return `${s.india} India · ${s.uae} UAE`;
  });

  protected readonly tierSplit = computed(() => {
    const s = this.summary();
    return `${s.tier1} · ${s.tier2} · ${s.tier3}`;
  });

  /** Unrated sits in the note, not the headline: it is a gap, not a tier. */
  protected readonly tierNote = computed(
    () => `${this.summary().unrated} unrated · tier 1 hires most`,
  );

  private readonly reloadToken = signal(0);

  protected readonly intensityLabel = intensityLabel;
  protected readonly marketLabel = marketLabel;
  protected readonly showText = showText;
  protected readonly showValue = showValue;
  protected readonly showList = showList;

  constructor() {
    effect(() => {
      const filters = this.filters();
      this.reloadToken();
      // A status change made on a detail page lands here too.
      this.network.version();
      void this.load(filters);
    });
  }

  private async load(filters: NetworkFilters): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      // The list, the per-company contact counts and the header strip, in
      // three requests for the whole page rather than one per row.
      const [companies, counts, summary] = await Promise.all([
        this.network.listCompanies(filters),
        this.network.contactCounts(),
        this.network.summary(),
      ]);
      this.companies.set(companies);
      this.counts.set(counts);
      this.summary.set(summary);
    } catch (cause) {
      this.companies.set([]);
      this.error.set(
        cause instanceof Error
          ? cause.message
          : 'Could not load the network. Check the connection and try again.',
      );
    } finally {
      this.loading.set(false);
    }
  }

  protected contactCount(company: TargetCompany): number {
    return this.counts().get(company.id) ?? 0;
  }

  protected applyFilters(change: Partial<NetworkFilters>): void {
    const next = { ...this.filters(), ...change };
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: paramsFromNetworkFilters(next),
      replaceUrl: true,
    });
  }

  protected clearFilters(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: paramsFromNetworkFilters(DEFAULT_NETWORK_FILTERS),
      replaceUrl: true,
    });
  }

  protected reload(): void {
    this.reloadToken.update((n) => n + 1);
  }
}
