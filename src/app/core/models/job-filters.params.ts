import type { Params } from '@angular/router';
import {
  DEFAULT_JOB_FILTERS,
  type FoundBy,
  type FreshnessWindow,
  type JobFilters,
  type JobSort,
  type JobSource,
  type MinScore,
  type RoleTrack,
  type StatusFilter,
} from './job.model';

/**
 * Filters live in the URL so a view is linkable and survives reload. A filter
 * sitting at its default is left out of the URL, so a bare /jobs and an
 * explicit /jobs?freshness=7&status=not_applied mean the same thing.
 */

function pick<T extends string>(raw: unknown, allowed: readonly T[], fallback: T): T {
  return typeof raw === 'string' && (allowed as readonly string[]).includes(raw)
    ? (raw as T)
    : fallback;
}

const TRACKS: readonly (RoleTrack | 'all')[] = ['all', 'SE', 'BA'];
const FRESHNESS: readonly FreshnessWindow[] = ['any', '1', '3', '7', '14'];
const SCORES: readonly MinScore[] = ['any', '60', '70', '75'];
const STATUSES: readonly StatusFilter[] = ['all', 'not_applied', 'applied', 'active'];
const SOURCES: readonly (JobSource | 'all')[] = ['all', 'routine', 'manual', 'muse', 'naukri'];
const FOUND_BY: readonly (FoundBy | 'all')[] = ['all', 'claude', 'muse'];
const SORTS: readonly JobSort[] = ['posted', 'score', 'captured'];

export function filtersFromParams(params: Params): JobFilters {
  const search = params['q'];
  return {
    track: pick(params['track'], TRACKS, DEFAULT_JOB_FILTERS.track),
    freshness: pick(params['freshness'], FRESHNESS, DEFAULT_JOB_FILTERS.freshness),
    minScore: pick(params['score'], SCORES, DEFAULT_JOB_FILTERS.minScore),
    status: pick(params['status'], STATUSES, DEFAULT_JOB_FILTERS.status),
    source: pick(params['source'], SOURCES, DEFAULT_JOB_FILTERS.source),
    foundBy: pick(params['found'], FOUND_BY, DEFAULT_JOB_FILTERS.foundBy),
    search: typeof search === 'string' ? search : DEFAULT_JOB_FILTERS.search,
    sort: pick(params['sort'], SORTS, DEFAULT_JOB_FILTERS.sort),
  };
}

/** Null drops the parameter from the URL, which is what a default does. */
export function paramsFromFilters(filters: JobFilters): Params {
  const d = DEFAULT_JOB_FILTERS;
  return {
    track: filters.track === d.track ? null : filters.track,
    freshness: filters.freshness === d.freshness ? null : filters.freshness,
    score: filters.minScore === d.minScore ? null : filters.minScore,
    status: filters.status === d.status ? null : filters.status,
    source: filters.source === d.source ? null : filters.source,
    found: filters.foundBy === d.foundBy ? null : filters.foundBy,
    q: filters.search.trim().length === 0 ? null : filters.search.trim(),
    sort: filters.sort === d.sort ? null : filters.sort,
  };
}

export function isDefaultFilters(filters: JobFilters): boolean {
  const params = paramsFromFilters(filters);
  return Object.values(params).every((value) => value === null);
}
