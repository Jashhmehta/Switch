import { describe, expect, it } from 'vitest';
import { cleanLink, linkHost, postingLinks, sameDestination } from './job.model';

const LINKEDIN = 'https://www.linkedin.com/jobs/view/4123456789';
const GREENHOUSE = 'https://job-boards.greenhouse.io/acme/jobs/7654321';

describe('postingLinks', () => {
  it('gives two labelled links when the two URLs differ', () => {
    const links = postingLinks(GREENHOUSE, LINKEDIN);
    expect(links).toHaveLength(2);
    // Apply first: it is the one he acts on.
    expect(links[0]).toMatchObject({ kind: 'apply', href: GREENHOUSE });
    expect(links[0].label).toBe('Apply on job-boards.greenhouse.io');
    expect(links[1]).toMatchObject({ kind: 'found', href: LINKEDIN });
    expect(links[1].label).toBe('Found on linkedin.com');
  });

  /**
   * Every populated row in the database today is in this state, so a naive
   * implementation would render a visible duplicate on all twelve of them.
   */
  it('collapses to one link when both URLs are the same', () => {
    const links = postingLinks(LINKEDIN, LINKEDIN);
    expect(links).toHaveLength(1);
    expect(links[0].kind).toBe('apply');
  });

  it('collapses when they differ only by query string or trailing slash', () => {
    expect(postingLinks(LINKEDIN, `${LINKEDIN}/?utm_source=share`)).toHaveLength(1);
    expect(postingLinks(`${GREENHOUSE}?gh_src=abc`, GREENHOUSE)).toHaveLength(1);
  });

  it('shows the apply link alone when there is no listing', () => {
    const links = postingLinks(GREENHOUSE, null);
    expect(links).toHaveLength(1);
    expect(links[0]).toMatchObject({ kind: 'apply', label: 'Apply on job-boards.greenhouse.io' });
  });

  it('shows the listing alone when there is no apply link', () => {
    const links = postingLinks(null, LINKEDIN);
    expect(links).toHaveLength(1);
    expect(links[0]).toMatchObject({ kind: 'found', label: 'Found on linkedin.com' });
  });

  /** No link at all, rather than an empty anchor or a placeholder. */
  it('gives nothing when both are missing or blank', () => {
    expect(postingLinks(null, null)).toEqual([]);
    expect(postingLinks('', '   ')).toEqual([]);
  });

  it('falls back to a bare verb when the host will not parse', () => {
    const links = postingLinks('not a url', null);
    expect(links[0]).toMatchObject({ label: 'Apply', host: null });
  });
});

describe('linkHost', () => {
  it('drops the www prefix and lowercases', () => {
    expect(linkHost('https://WWW.Naukri.com/job/123')).toBe('naukri.com');
  });

  it('keeps a meaningful subdomain', () => {
    expect(linkHost(GREENHOUSE)).toBe('job-boards.greenhouse.io');
  });

  it('returns null rather than guessing at a non-URL', () => {
    expect(linkHost('greenhouse')).toBeNull();
    expect(linkHost(null)).toBeNull();
  });
});

describe('sameDestination', () => {
  it('ignores the query string, fragment, trailing slash and case', () => {
    expect(sameDestination(LINKEDIN, `${LINKEDIN}/`)).toBe(true);
    expect(sameDestination(LINKEDIN, `${LINKEDIN}?utm=x`)).toBe(true);
    expect(sameDestination(LINKEDIN, `${LINKEDIN}#apply`)).toBe(true);
  });

  it('separates genuinely different destinations', () => {
    expect(sameDestination(LINKEDIN, GREENHOUSE)).toBe(false);
  });

  it('is false when either side is missing', () => {
    expect(sameDestination(null, LINKEDIN)).toBe(false);
  });
});

describe('cleanLink', () => {
  it('treats blank and whitespace as no link', () => {
    expect(cleanLink('')).toBeNull();
    expect(cleanLink('   ')).toBeNull();
    expect(cleanLink(null)).toBeNull();
  });

  it('trims a real link', () => {
    expect(cleanLink(`  ${LINKEDIN} `)).toBe(LINKEDIN);
  });
});
