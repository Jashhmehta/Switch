import { describe, expect, it } from 'vitest';
import { APP_NAME, pageTitle } from './title.strategy';

describe('pageTitle', () => {
  it('puts the app name last, so the distinguishing word survives truncation', () => {
    expect(pageTitle('Jobs')).toBe('Jobs · SWITCH');
    expect(pageTitle('Applications')).toBe('Applications · SWITCH');
    expect(pageTitle('Profile')).toBe('Profile · SWITCH');
  });

  it('uses the company for a job, not the word "Job"', () => {
    expect(pageTitle('MUFG')).toBe('MUFG · SWITCH');
  });

  it('falls back to the bare app name when there is no page', () => {
    // What a job detail page shows before the job loads, and when the job is
    // not in the database at all.
    expect(pageTitle(null)).toBe(APP_NAME);
    expect(pageTitle(undefined)).toBe(APP_NAME);
    expect(pageTitle('')).toBe(APP_NAME);
    expect(pageTitle('   ')).toBe(APP_NAME);
  });

  it('is exactly SWITCH, with no separator left dangling', () => {
    expect(APP_NAME).toBe('SWITCH');
    expect(pageTitle(null)).not.toContain('·');
  });
});
