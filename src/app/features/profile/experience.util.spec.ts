import { describe, expect, it } from 'vitest';
import {
  calculateExperience,
  formatExperience,
  type ExperienceSpan,
} from './experience.util';

/** Fixed so the suite does not change answer with the calendar. */
const TODAY = new Date(2026, 10, 15); // 15 Nov 2026

function span(
  startDate: string,
  endDate: string | null,
  overrides: Partial<ExperienceSpan> = {},
): ExperienceSpan {
  return {
    startDate,
    endDate,
    isCurrent: false,
    countsTowardExperience: true,
    ...overrides,
  };
}

describe('calculateExperience', () => {
  it('counts a current role from its start to today', () => {
    const result = calculateExperience(
      [span('2025-11-01', null, { isCurrent: true })],
      TODAY,
    );
    expect(result).toEqual({ years: 1, months: 0, totalMonths: 12 });
  });

  it('sums two sequential roles with no gap', () => {
    const result = calculateExperience(
      [
        span('2024-01-01', '2024-12-01'), // 12 months, through Dec 2024
        span('2025-01-01', '2025-06-01'), // 6 months, picks up in Jan 2025
      ],
      TODAY,
    );
    expect(result).toEqual({ years: 1, months: 6, totalMonths: 18 });
  });

  it('excludes the gap between two sequential roles', () => {
    const result = calculateExperience(
      [
        span('2024-01-01', '2024-06-01'), // 6 months
        // Jul to Dec 2024 unemployed
        span('2025-01-01', '2025-06-01'), // 6 months
      ],
      TODAY,
    );
    expect(result).toEqual({ years: 1, months: 0, totalMonths: 12 });
  });

  it('counts a fully contained role once, keeping the longer span', () => {
    const result = calculateExperience(
      [
        span('2023-01-01', '2025-12-01'), // 36 months
        span('2024-01-01', '2024-06-01'), // entirely inside the first
      ],
      TODAY,
    );
    expect(result).toEqual({ years: 3, months: 0, totalMonths: 36 });
  });

  it('counts partly overlapping roles as their union, not their sum', () => {
    const result = calculateExperience(
      [
        span('2024-01-01', '2024-12-01'), // 12 months
        span('2024-07-01', '2025-06-01'), // 12 months, 6 of them shared
      ],
      TODAY,
    );
    // 24 months if summed naively; the union is 18.
    expect(result).toEqual({ years: 1, months: 6, totalMonths: 18 });
  });

  it('excludes a role marked as not counting toward experience', () => {
    const result = calculateExperience(
      [
        span('2024-01-01', '2025-12-01', { countsTowardExperience: false }),
        span('2026-01-01', '2026-06-01'), // 6 months
      ],
      TODAY,
    );
    expect(result).toEqual({ years: 0, months: 6, totalMonths: 6 });
  });

  it('returns nothing for an empty array', () => {
    expect(calculateExperience([], TODAY)).toEqual({
      years: 0,
      months: 0,
      totalMonths: 0,
    });
  });

  it('discards a past role with no end date', () => {
    const result = calculateExperience([span('2024-01-01', null)], TODAY);
    expect(result.totalMonths).toBe(0);
  });

  it('does not double-count a concurrent teaching role', () => {
    // The case this function exists for: a visiting role held alongside a
    // full-time one, both counting. Summed, it reads 4y 3m. Merged, 3y 4m.
    const spans = [
      span('2023-07-01', '2024-12-01'), // 18 months
      span('2024-02-01', '2024-12-01'), // 11 months, all of them concurrent
      span('2025-01-01', null, { isCurrent: true }), // 22 months to Nov 2026
    ];
    const result = calculateExperience(spans, TODAY);
    expect(result).toEqual({ years: 3, months: 4, totalMonths: 40 });

    const summed = spans.reduce(
      (total, s) => total + calculateExperience([s], TODAY).totalMonths,
      0,
    );
    expect(summed).toBe(51); // 4y 3m, the overclaim this avoids
  });
});

describe('formatExperience', () => {
  it('drops a zero component', () => {
    expect(formatExperience({ years: 1, months: 0, totalMonths: 12 })).toBe('1y');
    expect(formatExperience({ years: 0, months: 7, totalMonths: 7 })).toBe('7m');
    expect(formatExperience({ years: 3, months: 5, totalMonths: 41 })).toBe('3y 5m');
  });

  it('shows 0m rather than an empty string', () => {
    expect(formatExperience({ years: 0, months: 0, totalMonths: 0 })).toBe('0m');
  });
});
