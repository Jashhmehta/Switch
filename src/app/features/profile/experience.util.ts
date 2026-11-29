import { addMonths, differenceInMonths, isValid, parseISO, startOfMonth } from 'date-fns';

export interface ExperienceSpan {
  startDate: string; // ISO date, always the 1st of a month
  endDate: string | null;
  isCurrent: boolean;
  countsTowardExperience: boolean;
}

export interface ExperienceTotal {
  years: number;
  months: number;
  totalMonths: number;
}

/** A half-open [start, end) run, in epoch milliseconds. */
interface Run {
  start: number;
  end: number;
}

function parse(iso: string | null): Date | null {
  if (!iso) return null;
  const date = parseISO(iso);
  return isValid(date) ? date : null;
}

/**
 * A stored end date names the last month worked, so the span runs to the start
 * of the following month. Without this a role from Jan to Mar reads as two
 * months, and a role ending in December is not continuous with one starting in
 * January.
 */
function exclusiveEnd(iso: string | null): Date | null {
  const date = parse(iso);
  return date ? addMonths(startOfMonth(date), 1) : null;
}

/**
 * Total experience across employment spans, counting overlapping months once.
 *
 * Concurrent roles are the reason this exists: summing each role's duration
 * independently reports months that were only lived once, which is an overclaim
 * on every resume it reaches.
 *
 * `today` is a parameter so callers, and tests, are not at the mercy of the
 * clock.
 */
export function calculateExperience(
  spans: ExperienceSpan[],
  today: Date = new Date(),
): ExperienceTotal {
  const runs: Run[] = [];

  for (const span of spans) {
    if (!span.countsTowardExperience) continue;

    const start = parse(span.startDate);
    if (!start) continue;

    // A span with no usable end contributes nothing: an unfinished role that
    // is not marked current is incomplete data, not an open-ended one.
    const end = span.isCurrent ? today : exclusiveEnd(span.endDate);
    if (!end) continue;

    if (end.getTime() <= start.getTime()) continue;
    runs.push({ start: start.getTime(), end: end.getTime() });
  }

  runs.sort((a, b) => a.start - b.start);

  const merged: Run[] = [];
  for (const run of runs) {
    const open = merged.at(-1);
    // Touching counts as continuous: [a, b) then [b, c) is one unbroken run.
    if (open && run.start <= open.end) {
      open.end = Math.max(open.end, run.end);
    } else {
      merged.push({ ...run });
    }
  }

  const totalMonths = merged.reduce(
    (sum, run) => sum + differenceInMonths(new Date(run.end), new Date(run.start)),
    0,
  );

  return {
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
    totalMonths,
  };
}

/** `3y 5m`, or `0m` when there is nothing to show. */
export function formatExperience(total: ExperienceTotal): string {
  if (total.totalMonths === 0) return '0m';
  const parts: string[] = [];
  if (total.years > 0) parts.push(`${total.years}y`);
  if (total.months > 0) parts.push(`${total.months}m`);
  return parts.join(' ');
}
