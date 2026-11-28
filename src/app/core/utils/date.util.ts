import { format, parseISO } from 'date-fns';

/**
 * The only place dates are turned into strings. Never inline toLocaleDateString.
 */
export function formatDate(iso: string | null | undefined, pattern = 'd MMM yyyy'): string {
  if (!iso) {
    return 'Not stated';
  }
  const parsed = parseISO(iso);
  return Number.isNaN(parsed.getTime()) ? 'Not stated' : format(parsed, pattern);
}

/**
 * A Date as a yyyy-MM-dd string in the local calendar.
 *
 * toISOString would convert to UTC first, which east of Greenwich moves local
 * midnight back into the previous day and shifts every date column by one.
 */
export function toIsoDate(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

/** Today in the local calendar, as yyyy-MM-dd. */
export function todayIso(): string {
  return toIsoDate(new Date());
}

/** A local date N days from the given ISO date, as yyyy-MM-dd. */
export function isoPlusDays(iso: string, days: number): string {
  const date = parseISO(iso);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

/** Parses a yyyy-MM-dd column into a local Date, for the datepicker. */
export function dateFromIso(iso: string | null): Date | null {
  if (!iso) {
    return null;
  }
  const parsed = parseISO(iso);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Whole days from an ISO date to today, computed fresh on every call. */
export function daysSinceIso(iso: string | null): number | null {
  if (!iso) {
    return null;
  }
  const then = parseISO(iso);
  if (Number.isNaN(then.getTime())) {
    return null;
  }
  const now = new Date();
  const a = new Date(then.getFullYear(), then.getMonth(), then.getDate());
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}
