/**
 * Freshness is computed at render time from days since posted, never stored.
 * A null value is a real state and reads as "Date not stated", never blank.
 */
export type FreshnessTone = 'fresh' | 'neutral' | 'stale' | 'unknown';

export interface Freshness {
  label: string;
  tone: FreshnessTone;
}

export function freshnessOf(daysSincePosted: number | null): Freshness {
  if (daysSincePosted === null) {
    return { label: 'Date not stated', tone: 'unknown' };
  }

  const days = Math.max(0, Math.trunc(daysSincePosted));
  const tone: FreshnessTone = days <= 2 ? 'fresh' : days <= 7 ? 'neutral' : 'stale';

  if (days === 0) {
    return { label: 'Today', tone };
  }
  if (days === 1) {
    return { label: 'Yesterday', tone };
  }
  if (days <= 6) {
    return { label: `${days} days ago`, tone };
  }
  if (days <= 13) {
    return { label: 'Last week', tone };
  }
  const weeks = Math.floor(days / 7);
  return { label: `${weeks} weeks ago`, tone };
}

/** Days between a posted date and today, computed fresh on every call. */
export function daysSince(isoDate: string | null, today = new Date()): number | null {
  if (!isoDate) {
    return null;
  }
  const posted = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(posted.getTime())) {
    return null;
  }
  const midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const ms = midnight.getTime() - posted.getTime();
  return Math.round(ms / 86_400_000);
}
