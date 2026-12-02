import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DISMISSAL_REASONS, reasonLabel, REASON_REQUIRING_DETAIL } from './dismissal-reasons';

/**
 * A reason code has to be added in two places: this list and the database
 * check constraint. Nothing enforces that at runtime, and a code the database
 * rejects turns every dismissal with it into an error the user sees, so the
 * two are compared here.
 */
describe('dismissal reasons', () => {
  const sql = readFileSync('supabase/dismissal_feedback.sql', 'utf8');
  const constraint = sql.slice(
    sql.indexOf('job_feedback_reason_code_check'),
    sql.indexOf('))', sql.indexOf('job_feedback_reason_code_check')),
  );

  it('has every code in the database check constraint', () => {
    for (const reason of DISMISSAL_REASONS) {
      expect(constraint, `${reason.code} is missing from the check constraint`).toContain(
        `'${reason.code}'`,
      );
    }
  });

  it('declares no code the database would reject', () => {
    const inSql = [...constraint.matchAll(/'([a-z_]+)'/g)].map((match) => match[1]);
    const known = DISMISSAL_REASONS.map((reason) => reason.code);
    expect([...inSql].sort()).toEqual([...known].sort());
  });

  it('has unique codes and non-empty labels', () => {
    const codes = DISMISSAL_REASONS.map((reason) => reason.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(DISMISSAL_REASONS.every((reason) => reason.label.trim().length > 0)).toBe(true);
  });

  it('keeps the code that demands a detail', () => {
    expect(DISMISSAL_REASONS.some((reason) => reason.code === REASON_REQUIRING_DETAIL)).toBe(true);
  });

  it('falls back to the raw code rather than throwing on an unknown one', () => {
    expect(reasonLabel('pay_too_low')).toBe('Pay below my range');
    expect(reasonLabel('not_a_code')).toBe('not_a_code');
  });

  it('writes no em dash in any label', () => {
    expect(DISMISSAL_REASONS.some((reason) => reason.label.includes('—'))).toBe(false);
  });
});
