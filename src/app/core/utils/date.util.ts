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
