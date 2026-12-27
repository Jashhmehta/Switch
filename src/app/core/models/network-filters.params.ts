import type { Params } from '@angular/router';
import {
  DEFAULT_NETWORK_FILTERS,
  type IntensityFilter,
  type Market,
  type NetworkFilters,
} from './network.model';

/**
 * The Network filters live in the URL, the same way the Jobs filters do, so a
 * filtered view is linkable and survives a reload. A filter sitting at its
 * default is left out of the URL.
 *
 * Only market and intensity are validated against a fixed list. The rest are
 * free text columns whose real values come from the data rather than from an
 * enum, so a value the dictionary no longer holds simply matches nothing: it
 * cannot be a crash, and clamping it to a guess would be worse than an empty
 * result the user can see and clear.
 */

const MARKETS: readonly (Market | 'all')[] = ['all', 'india', 'uae'];
const INTENSITIES: readonly IntensityFilter[] = ['all', '1', '2', '3', 'unrated'];

function pick<T extends string>(raw: unknown, allowed: readonly T[], fallback: T): T {
  return typeof raw === 'string' && (allowed as readonly string[]).includes(raw)
    ? (raw as T)
    : fallback;
}

function text(raw: unknown, fallback: string): string {
  return typeof raw === 'string' && raw.trim().length > 0 ? raw : fallback;
}

export function networkFiltersFromParams(params: Params): NetworkFilters {
  const d = DEFAULT_NETWORK_FILTERS;
  return {
    market: pick(params['market'], MARKETS, d.market),
    intensity: pick(params['tier'], INTENSITIES, d.intensity),
    origin: text(params['origin'], d.origin),
    frequency: text(params['frequency'], d.frequency),
    channel: text(params['channel'], d.channel),
    remote: text(params['remote'], d.remote),
    entryLevel: text(params['entry'], d.entryLevel),
    roleFamily: text(params['family'], d.roleFamily),
    location: text(params['location'], d.location),
    status: text(params['status'], d.status),
    searchStatus: text(params['search_status'], d.searchStatus),
    search: typeof params['q'] === 'string' ? params['q'] : d.search,
  };
}

/** Null drops the parameter from the URL, which is what a default does. */
export function paramsFromNetworkFilters(filters: NetworkFilters): Params {
  const d = DEFAULT_NETWORK_FILTERS;
  return {
    market: filters.market === d.market ? null : filters.market,
    tier: filters.intensity === d.intensity ? null : filters.intensity,
    origin: filters.origin === d.origin ? null : filters.origin,
    frequency: filters.frequency === d.frequency ? null : filters.frequency,
    channel: filters.channel === d.channel ? null : filters.channel,
    remote: filters.remote === d.remote ? null : filters.remote,
    entry: filters.entryLevel === d.entryLevel ? null : filters.entryLevel,
    family: filters.roleFamily === d.roleFamily ? null : filters.roleFamily,
    location: filters.location === d.location ? null : filters.location,
    status: filters.status === d.status ? null : filters.status,
    search_status: filters.searchStatus === d.searchStatus ? null : filters.searchStatus,
    q: filters.search.trim().length === 0 ? null : filters.search.trim(),
  };
}

export function isDefaultNetworkFilters(filters: NetworkFilters): boolean {
  return Object.values(paramsFromNetworkFilters(filters)).every((value) => value === null);
}
