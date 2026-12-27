import { describe, expect, it } from 'vitest';
import {
  intensityLabel,
  NOT_RECORDED,
  noteLines,
  showList,
  showText,
  showValue,
} from './network.model';
import { searchCompanies } from '../services/network.service';
import type { TargetCompany } from './network.model';

function company(overrides: Partial<TargetCompany>): TargetCompany {
  return {
    id: 'id',
    company: 'Acme',
    website: null,
    careersUrl: null,
    atsPlatform: null,
    atsSlug: null,
    market: 'india',
    companyOrigin: null,
    industry: null,
    productDomain: null,
    sizeBand: null,
    indiaLocations: [],
    seFunctionName: null,
    seTitlesUsed: [],
    seRoleFamilies: [],
    leaderTitle: null,
    seTeamSizeIndia: null,
    hiringFrequency: null,
    seHiringIntensity: null,
    experienceRangeSeen: null,
    hiresAtEntryLevel: null,
    hiringChannels: [],
    primaryChannel: null,
    salaryBand: null,
    remotePolicy: null,
    techStack: null,
    evidenceUrl: null,
    evidenceDate: null,
    notes: null,
    status: 'new',
    contactsSearchedAt: null,
    contactsSearchStatus: 'pending',
    researchedOn: null,
    ...overrides,
  };
}

/**
 * The distinction the whole screen rests on: a null column was never
 * researched, a stored 'unknown' was researched and nobody knew. They must
 * never render the same way.
 */
describe('null versus the stored word unknown', () => {
  it('renders a null as a dash', () => {
    expect(showText(null)).toBe(NOT_RECORDED);
    expect(showValue(null)).toBe(NOT_RECORDED);
    expect(showText('   ')).toBe(NOT_RECORDED);
  });

  it('renders a stored unknown as the word', () => {
    expect(showValue('unknown')).toBe('Unknown');
  });

  it('renders an empty array as a dash, not as empty text', () => {
    expect(showList([])).toBe(NOT_RECORDED);
    expect(showList(null)).toBe(NOT_RECORDED);
    expect(showList(['presales', 'sales_engineering'])).toBe('Presales, Sales engineering');
  });
});

describe('intensityLabel', () => {
  it('names the three tiers', () => {
    expect(intensityLabel(1)).toBe('Tier 1');
    expect(intensityLabel(2)).toBe('Tier 2');
    expect(intensityLabel(3)).toBe('Tier 3');
  });

  it('calls a null unrated rather than coercing it to a tier', () => {
    expect(intensityLabel(null)).toBe('Unrated');
  });
});

describe('noteLines', () => {
  it('splits the pipe separated fragments into lines', () => {
    expect(noteLines('HQ: United States | Earlier fit-based pass, tier 2: good')).toEqual([
      'HQ: United States',
      'Earlier fit-based pass, tier 2: good',
    ]);
  });

  it('returns a single line when there is no separator', () => {
    expect(noteLines('Just one note')).toEqual(['Just one note']);
  });

  it('returns nothing for a null', () => {
    expect(noteLines(null)).toEqual([]);
  });
});

describe('searchCompanies', () => {
  const rows = [
    company({ id: 'a', company: 'MongoDB', market: 'india' }),
    company({ id: 'b', company: 'MongoDB', market: 'uae' }),
    company({ id: 'c', company: 'Zoho', industry: 'SaaS' }),
    company({ id: 'd', company: 'Acme', seTitlesUsed: ['Presales Solutions Engineer'] }),
    company({ id: 'e', company: 'Beta', techStack: 'Kubernetes, Kafka' }),
  ];

  it('returns both rows of a company that exists in two markets', () => {
    const found = searchCompanies(rows, 'mongodb');
    expect(found).toHaveLength(2);
    expect(found.map((r) => r.market)).toEqual(['india', 'uae']);
    // Distinct ids, so a list keyed on id cannot collapse them.
    expect(new Set(found.map((r) => r.id)).size).toBe(2);
  });

  it('searches the array column as well as the text ones', () => {
    expect(searchCompanies(rows, 'solutions engineer').map((r) => r.id)).toEqual(['d']);
    expect(searchCompanies(rows, 'saas').map((r) => r.id)).toEqual(['c']);
    expect(searchCompanies(rows, 'kafka').map((r) => r.id)).toEqual(['e']);
  });

  it('treats a blank or whitespace term as no filter', () => {
    expect(searchCompanies(rows, '')).toHaveLength(rows.length);
    expect(searchCompanies(rows, '   ')).toHaveLength(rows.length);
  });
});
