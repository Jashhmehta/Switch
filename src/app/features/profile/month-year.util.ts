/** Month and year selects only. No free-text date entry anywhere. */

export const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const FIRST_YEAR = 1990;

/** Newest first, so the common choice is at the top of the list. */
export function yearOptions(today: Date = new Date()): number[] {
  const current = today.getFullYear();
  const years: number[] = [];
  for (let year = current; year >= FIRST_YEAR; year--) {
    years.push(year);
  }
  return years;
}

/** Month is 1 to 12. The stored date is always the 1st of that month. */
export function toIsoMonth(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}-01`;
}

export function yearOf(iso: string | null): number | null {
  if (!iso) return null;
  const year = Number(iso.slice(0, 4));
  return Number.isFinite(year) ? year : null;
}

export function monthOf(iso: string | null): number | null {
  if (!iso) return null;
  const month = Number(iso.slice(5, 7));
  return Number.isFinite(month) && month >= 1 && month <= 12 ? month : null;
}

/** `Jan 2025`, or an empty string when there is no date. */
export function formatMonthYear(iso: string | null): string {
  const year = yearOf(iso);
  const month = monthOf(iso);
  if (year === null || month === null) return '';
  return `${MONTHS[month - 1]} ${year}`;
}
