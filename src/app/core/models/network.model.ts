/**
 * The target-company dictionary, and the people at those companies.
 *
 * Every column on target_companies except company, market and status is
 * nullable, and a lot of them genuinely are null: that is a research gap, not
 * a zero. Nothing here coerces a null into a default, and the UI renders it
 * as a dash rather than as the word "unknown", because several columns store
 * a literal 'unknown' that means something different — asked, and the answer
 * was that nobody knows.
 */

export type Market = 'india' | 'uae';

/** 1 is the most active hirer. Null means never assessed, not worst. */
export type HiringIntensity = 1 | 2 | 3;

export const MARKET_LABELS: Readonly<Record<Market, string>> = {
  india: 'India',
  uae: 'UAE',
};

export const INTENSITY_LABELS: Readonly<Record<HiringIntensity, string>> = {
  1: 'Tier 1',
  2: 'Tier 2',
  3: 'Tier 3',
};

export const COMPANY_STATUSES = [
  'new',
  'contacts_found',
  'outreach_started',
  'responded',
  'dead',
] as const;

export type CompanyStatus = (typeof COMPANY_STATUSES)[number];

export const COMPANY_STATUS_LABELS: Readonly<Record<CompanyStatus, string>> = {
  new: 'New',
  contacts_found: 'Contacts found',
  outreach_started: 'Outreach started',
  responded: 'Responded',
  dead: 'Dead',
};

export const CONTACT_SEARCH_STATUSES = [
  'pending',
  'in_progress',
  'done',
  'failed',
  'skipped',
] as const;

export type ContactSearchStatus = (typeof CONTACT_SEARCH_STATUSES)[number];

export const CONTACT_SEARCH_LABELS: Readonly<Record<ContactSearchStatus, string>> = {
  pending: 'Search pending',
  in_progress: 'Search running',
  done: 'Search done',
  failed: 'Search failed',
  skipped: 'Search skipped',
};

export const COMPANY_ORIGINS = [
  'indian_product',
  'indian_services',
  'mnc_gcc',
  'mnc_india_office',
  'global_startup',
] as const;

export type CompanyOrigin = (typeof COMPANY_ORIGINS)[number];

export const COMPANY_ORIGIN_LABELS: Readonly<Record<CompanyOrigin, string>> = {
  indian_product: 'Indian product',
  indian_services: 'Indian services',
  mnc_gcc: 'MNC GCC',
  mnc_india_office: 'MNC India office',
  global_startup: 'Global startup',
};

export const HIRING_FREQUENCIES = [
  'continuous',
  'frequent',
  'occasional',
  'rare',
  'unknown',
] as const;

export type HiringFrequency = (typeof HIRING_FREQUENCIES)[number];

export const ROLE_FAMILIES = [
  'presales',
  'sales_engineering',
  'solution_architecture',
  'implementation',
  'professional_services',
  'customer_success_engineering',
  'technical_account_management',
] as const;

export type RoleFamily = (typeof ROLE_FAMILIES)[number];

export const HIRING_CHANNELS = [
  'careers_page',
  'linkedin',
  'naukri',
  'instahyre',
  'hirist',
  'cutshort',
  'agency',
  'referral',
  'campus',
  'internal_mobility',
] as const;

export type HiringChannel = (typeof HIRING_CHANNELS)[number];

export const REMOTE_POLICIES = ['onsite', 'hybrid', 'remote', 'varies', 'unknown'] as const;
export type RemotePolicy = (typeof REMOTE_POLICIES)[number];

export const ENTRY_LEVEL_ANSWERS = ['yes', 'no', 'unknown'] as const;
export type EntryLevelAnswer = (typeof ENTRY_LEVEL_ANSWERS)[number];

export const CONTACT_TYPES = [
  'hiring_manager',
  'se_leader',
  'se_ic',
  'recruiter',
  'talent_acquisition',
  'other',
] as const;

export type ContactType = (typeof CONTACT_TYPES)[number];

export const CONTACT_TYPE_LABELS: Readonly<Record<ContactType, string>> = {
  hiring_manager: 'Hiring manager',
  se_leader: 'SE leader',
  se_ic: 'SE IC',
  recruiter: 'Recruiter',
  talent_acquisition: 'Talent acquisition',
  other: 'Other',
};

export const OUTREACH_STATUSES = [
  'not_contacted',
  'connection_sent',
  'connection_accepted',
  'dm_sent',
  'email_sent',
  'replied',
  'meeting_booked',
  'referred',
  'dead',
] as const;

export type OutreachStatus = (typeof OUTREACH_STATUSES)[number];

export const OUTREACH_STATUS_LABELS: Readonly<Record<OutreachStatus, string>> = {
  not_contacted: 'Not contacted',
  connection_sent: 'Connection sent',
  connection_accepted: 'Connection accepted',
  dm_sent: 'DM sent',
  email_sent: 'Email sent',
  replied: 'Replied',
  meeting_booked: 'Meeting booked',
  referred: 'Referred',
  dead: 'Dead',
};

/**
 * The statuses that mean an approach has actually gone out. Moving into any
 * of these stamps last_contacted_at; the rest are states the outreach passes
 * through without a new message being sent.
 */
export const CONTACTED_STATUSES: readonly OutreachStatus[] = [
  'connection_sent',
  'dm_sent',
  'email_sent',
];

/** One row of target_companies. Field names mirror the columns, in camel. */
export interface TargetCompany {
  id: string;
  company: string;
  website: string | null;
  careersUrl: string | null;
  atsPlatform: string | null;
  atsSlug: string | null;
  market: string;
  companyOrigin: string | null;
  industry: string | null;
  productDomain: string | null;
  sizeBand: string | null;
  indiaLocations: string[];
  seFunctionName: string | null;
  seTitlesUsed: string[];
  seRoleFamilies: string[];
  leaderTitle: string | null;
  seTeamSizeIndia: string | null;
  hiringFrequency: string | null;
  seHiringIntensity: number | null;
  experienceRangeSeen: string | null;
  hiresAtEntryLevel: string | null;
  hiringChannels: string[];
  primaryChannel: string | null;
  salaryBand: string | null;
  remotePolicy: string | null;
  techStack: string | null;
  evidenceUrl: string | null;
  evidenceDate: string | null;
  notes: string | null;
  status: string;
  contactsSearchedAt: string | null;
  contactsSearchStatus: string | null;
  researchedOn: string | null;
}

export interface Contact {
  id: string;
  companyId: string | null;
  company: string;
  fullName: string;
  roleTitle: string | null;
  contactType: string | null;
  linkedinUrl: string | null;
  location: string | null;
  /** Deliberately unfilled for now. The column and its cell both stay. */
  email: string | null;
  emailVerified: boolean;
  mutualConnections: number | null;
  outreachStatus: string;
  outreachChannel: string | null;
  firstContactedAt: string | null;
  lastContactedAt: string | null;
  repliedAt: string | null;
  notes: string | null;
}

// ----------------------------------------------------------------- filters

/** 'unrated' is the 58 rows that were never assessed, as its own value. */
export type IntensityFilter = 'all' | '1' | '2' | '3' | 'unrated';

export interface NetworkFilters {
  market: Market | 'all';
  intensity: IntensityFilter;
  origin: string;
  frequency: string;
  channel: string;
  remote: string;
  entryLevel: string;
  roleFamily: string;
  location: string;
  status: string;
  searchStatus: string;
  search: string;
}

export const DEFAULT_NETWORK_FILTERS: NetworkFilters = {
  market: 'all',
  intensity: 'all',
  origin: 'all',
  frequency: 'all',
  channel: 'all',
  remote: 'all',
  entryLevel: 'all',
  roleFamily: 'all',
  location: 'all',
  status: 'all',
  searchStatus: 'all',
  search: '',
};

// ------------------------------------------------------------------ labels

/** A stored snake_case value, shown as words. */
export function humanise(value: string): string {
  return value.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
}

/**
 * The dash the UI shows for a column that was never filled in. A stored
 * 'unknown' is a different fact — the question was asked and nobody knew —
 * and is shown as the word, so the two are never confused.
 */
export const NOT_RECORDED = '—';

export function showText(value: string | null | undefined): string {
  return value === null || value === undefined || value.trim() === '' ? NOT_RECORDED : value;
}

export function showValue(value: string | null | undefined): string {
  return value === null || value === undefined || value.trim() === ''
    ? NOT_RECORDED
    : humanise(value);
}

export function showList(values: readonly string[] | null | undefined): string {
  if (!values || values.length === 0) {
    return NOT_RECORDED;
  }
  return values.map(humanise).join(', ');
}

/** humanise would give "Uae", which is a country code, not a word. */
export function marketLabel(value: string | null): string {
  if (value === 'india' || value === 'uae') {
    return MARKET_LABELS[value];
  }
  return showValue(value);
}

export function intensityLabel(value: number | null): string {
  if (value === 1 || value === 2 || value === 3) {
    return INTENSITY_LABELS[value];
  }
  return 'Unrated';
}

/**
 * notes holds several provenance fragments joined with " | ". Split so each
 * reads as its own line; a note with no separator comes back as one line.
 */
export function noteLines(notes: string | null): string[] {
  if (notes === null) {
    return [];
  }
  return notes
    .split('|')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}
