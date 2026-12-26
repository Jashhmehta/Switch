import { describe, expect, it } from 'vitest';
import { cleanLink, postingLinks, sameDestination } from './job.model';

/**
 * Every production row today has listing_url either null or byte-identical
 * to apply_link, so the two-button case cannot be exercised against real
 * data. It is covered here instead, along with the fallbacks that matter
 * most: a null must never reach an anchor.
 */
describe('postingLinks', () => {
  const listing = 'https://www.linkedin.com/jobs/view/4495462904/';
  const ats = 'https://job-boards.greenhouse.io/acme/jobs/123';

  it('shows two links when the destinations differ, with Apply as the primary', () => {
    const links = postingLinks(ats, listing);
    expect(links.primary).toBe(ats);
    expect(links.primaryLabel).toBe('Apply');
    expect(links.secondary).toBe(listing);
  });

  it('shows one link when both columns hold the same URL', () => {
    const links = postingLinks(listing, listing);
    expect(links.primary).toBe(listing);
    expect(links.primaryLabel).toBe('Open posting');
    expect(links.secondary).toBeNull();
  });

  it('ignores the query string and a trailing slash when comparing', () => {
    const links = postingLinks(`${listing}?src=sweep`, listing.replace(/\/$/, ''));
    expect(links.secondary).toBeNull();
  });

  it('falls back to the apply link alone when there is no listing', () => {
    const links = postingLinks(ats, null);
    expect(links.primary).toBe(ats);
    expect(links.primaryLabel).toBe('Open posting');
    expect(links.secondary).toBeNull();
  });

  it('shows the listing alone when there is nowhere to apply', () => {
    const links = postingLinks(null, listing);
    expect(links.primary).toBe(listing);
    expect(links.primaryLabel).toBe('View listing');
    expect(links.secondary).toBeNull();
  });

  it('renders no link at all when both are missing or blank', () => {
    expect(postingLinks(null, null).primary).toBeNull();
    expect(postingLinks('', '   ').primary).toBeNull();
  });
});

describe('cleanLink', () => {
  it('turns a blank string into null so no empty anchor is rendered', () => {
    expect(cleanLink('   ')).toBeNull();
    expect(cleanLink(null)).toBeNull();
    expect(cleanLink(' https://example.com ')).toBe('https://example.com');
  });
});

describe('sameDestination', () => {
  it('is false when either side is missing', () => {
    expect(sameDestination(null, 'https://example.com')).toBe(false);
    expect(sameDestination('https://example.com', null)).toBe(false);
  });

  it('compares case insensitively', () => {
    expect(sameDestination('https://Example.com/Jobs/', 'https://example.com/jobs')).toBe(true);
  });

  it('keeps genuinely different paths apart', () => {
    expect(sameDestination('https://example.com/a', 'https://example.com/b')).toBe(false);
  });
});
