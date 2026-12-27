import type { Database } from '../supabase/database.types';
import type { ApplicationStatus } from './application.model';

// Taken from the generated enums so a change in the database shows up here as
// a compile error rather than as a wrong string at runtime.
export type RoleTrack = Database['public']['Enums']['role_track'];
export type JobSource = Database['public']['Enums']['job_source'];
export type LegitStatus = Database['public']['Enums']['legit_status'];

export interface ScoreBreakdown {
  requirements: number; // out of 35
  experience: number; // out of 25
  competition: number; // out of 20
  blockers: number; // out of 20
  penalties?: { reason: string; points: number }[];
}

export interface Job {
  id: string;
  source: JobSource;
  sourceSite: string | null;
  roleTrack: RoleTrack;
  company: string;
  companyType: string | null;
  roleTitle: string;
  location: string | null;
  workMode: string | null;
  experienceRequired: string | null;
  salaryRange: string | null;
  postedAt: string | null; // ISO date
  capturedAt: string;
  applyLink: string | null;
  /** Where the job was first seen: the LinkedIn post, the Naukri posting. */
  listingUrl: string | null;
  /** Generated in Postgres from source. Never written from here. */
  foundBy: FoundBy | null;
  jdResponsibilities: string | null;
  jdRequirements: string | null;
  jdRaw: string | null;
  confidenceScore: number | null;
  scoreBreakdown: ScoreBreakdown | null;
  whyFit: string | null;
  gaps: string | null;
  legit: LegitStatus | null;
  legitNote: string | null;
  isActive: boolean;
  /** Set when the user said they are not interested. Null means visible. */
  dismissedAt: string | null;
  dismissedReason: string | null;
  /** True for a job the user entered rather than a sweep capturing it. */
  addedByUser: boolean;
  // from v_jobs
  isApplied: boolean;
  applicationId: string | null;
  applicationStatus: ApplicationStatus | null;
  appliedAt: string | null;
  daysSincePosted: number | null;
}

export const ROLE_TRACK_LABELS: Readonly<Record<RoleTrack, string>> = {
  SE: 'Solution Engineer',
  BA: 'Business Analyst',
};

export const JOB_SOURCE_LABELS: Readonly<Record<JobSource, string>> = {
  routine: 'Routine',
  manual: 'Manual',
  muse: 'Muse',
  naukri: 'Naukri',
};

/**
 * jobs.found_by, a generated column: routine and manual are Claude's sweeps,
 * muse and naukri are Muse's. Typed as a union rather than read back as bare
 * text so a new value in the database shows up here as a compile error.
 *
 * It is a plain text column, so the database cannot promise it is one of
 * these three. isFoundBy guards the value before it is trusted.
 */
export type FoundBy = 'claude' | 'muse' | 'other';

export const FOUND_BY_LABELS: Readonly<Record<FoundBy, string>> = {
  claude: 'Claude',
  muse: 'Muse',
  other: 'Other',
};

export function isFoundBy(value: unknown): value is FoundBy {
  return value === 'claude' || value === 'muse' || value === 'other';
}

/**
 * Which sources roll up into each found_by value. The mapping lives in the
 * generated column; this mirrors it so the list can be narrowed server side,
 * because v_jobs does not expose found_by to filter on.
 */
export const FOUND_BY_SOURCES: Readonly<Record<FoundBy, readonly JobSource[]>> = {
  claude: ['routine', 'manual'],
  muse: ['muse', 'naukri'],
  other: [],
};

/**
 * Whether two links point at the same place for the reader's purposes.
 * The query string and a trailing slash are dropped, so a Naukri URL that
 * carries a tracking parameter on one column and not the other is still one
 * link rather than two that look identical.
 */
export function sameDestination(a: string | null, b: string | null): boolean {
  if (a === null || b === null) {
    return false;
  }
  return normaliseLink(a) === normaliseLink(b);
}

function normaliseLink(value: string): string {
  const withoutQuery = value.trim().split(/[?#]/)[0];
  return withoutQuery.replace(/\/+$/, '').toLowerCase();
}

/**
 * The one or two links a posting is worth showing, worked out once so the
 * job detail page and the applications table cannot disagree.
 *
 * Applying is the primary action whenever there is somewhere to apply. The
 * listing only earns a second button when it genuinely goes somewhere else:
 * Naukri writes the same URL into both columns, and most older rows have no
 * listing_url at all.
 */
/**
 * One link to a posting, already labelled for display.
 *
 * "apply" is where Jash actually applies; "found" is where the job was first
 * seen. They are the same URL far more often than not, which is why
 * postingLinks collapses them rather than rendering a visible duplicate.
 */
export interface PostingLink {
  href: string;
  /** "Apply on naukri.com", or just "Apply" when the host will not parse. */
  label: string;
  kind: 'apply' | 'found';
  host: string | null;
}

/**
 * The host, for link text, so it is clear where a link goes before clicking.
 * Returns null rather than guessing when the value will not parse as a URL.
 */
export function linkHost(url: string | null): string | null {
  if (url === null) {
    return null;
  }
  try {
    const host = new URL(url.trim()).hostname.toLowerCase();
    return host.startsWith('www.') ? host.slice(4) : host;
  } catch {
    return null;
  }
}

function labelled(href: string, kind: 'apply' | 'found'): PostingLink {
  const host = linkHost(href);
  const verb = kind === 'apply' ? 'Apply' : 'Found';
  const label = host === null ? verb : `${verb} on ${host}`;
  return { href, label, kind, host };
}

/**
 * The links to show for one job, apply first.
 *
 * Three different things produce a job with no listing_url, and only one of
 * them is a gap: employer-board jobs never have a separate one, 22 older
 * LinkedIn rows lost theirs permanently, and new rows always carry one. So a
 * missing listing_url renders as nothing at all — no placeholder, no warning.
 * Where the two URLs point at the same place, that is one link, not two.
 */
export function postingLinks(applyLink: string | null, listingUrl: string | null): PostingLink[] {
  const apply = cleanLink(applyLink);
  const listing = cleanLink(listingUrl);

  if (apply !== null && listing !== null && !sameDestination(apply, listing)) {
    return [labelled(apply, 'apply'), labelled(listing, 'found')];
  }
  if (apply !== null) {
    return [labelled(apply, 'apply')];
  }
  if (listing !== null) {
    return [labelled(listing, 'found')];
  }
  return [];
}

/** Null, or a string of nothing but spaces, is no link at all. */
export function cleanLink(value: string | null): string | null {
  if (value === null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

export const LEGIT_LABELS: Readonly<Record<LegitStatus, string>> = {
  verified: 'Verified',
  probably_genuine: 'Probably genuine',
  unverified: 'Unverified',
};

// ----------------------------------------------------------------- filters
export type FreshnessWindow = 'any' | '1' | '3' | '7' | '14';
export type MinScore = 'any' | '60' | '70' | '75';
export type StatusFilter = 'all' | 'not_applied' | 'applied' | 'active';
export type JobSort = 'posted' | 'score' | 'captured';

export interface JobFilters {
  track: RoleTrack | 'all';
  freshness: FreshnessWindow;
  minScore: MinScore;
  status: StatusFilter;
  source: JobSource | 'all';
  foundBy: FoundBy | 'all';
  search: string;
  sort: JobSort;
}

export const DEFAULT_JOB_FILTERS: JobFilters = {
  track: 'all',
  freshness: '7',
  minScore: 'any',
  status: 'not_applied',
  source: 'all',
  foundBy: 'all',
  search: '',
  sort: 'posted',
};

// --------------------------------------------------------------- dismissing

// Dismissal reasons moved to core/dismissal-reasons.ts, which is the single
// place a reason code is added, alongside the database check constraint. They
// are no longer free text: the code is the signal the sweeps aggregate on.

// ------------------------------------------------------------- manual entry

/** Where a job the user entered came from. Stored in source_site. */
export const MANUAL_SOURCE_SITES = [
  'Naukri',
  'LinkedIn',
  'Referral',
  'Recruiter email',
  'Company site',
  'Other',
] as const;

export type ManualSourceSite = (typeof MANUAL_SOURCE_SITES)[number];

export const WORK_MODES = ['On-site', 'Hybrid', 'Remote'] as const;

/** What the add-job form collects. Everything past the first block is optional. */
export interface ManualJobInput {
  company: string;
  roleTitle: string;
  roleTrack: RoleTrack;
  sourceSite: string;
  appliedAt: string;
  status: ApplicationStatus;
  location: string;
  workMode: string;
  experienceRequired: string;
  salaryRange: string;
  postedAt: string | null;
  applyLink: string;
  jdResponsibilities: string;
  jdRequirements: string;
  recruiterName: string;
  recruiterEmail: string;
  notes: string;
}

/**
 * What add_manual_job returns. A duplicate is an answer, not an error: the
 * job already exists and the user is offered the one they already have.
 */
export interface ManualJobResult {
  jobId: string;
  isDuplicate: boolean;
  existingSource: string | null;
  existingSourceSite: string | null;
}

export function emptyManualJob(today: string): ManualJobInput {
  return {
    company: '',
    roleTitle: '',
    roleTrack: 'SE',
    sourceSite: 'Naukri',
    appliedAt: today,
    status: 'applied',
    location: '',
    workMode: '',
    experienceRequired: '',
    salaryRange: '',
    postedAt: null,
    applyLink: '',
    jdResponsibilities: '',
    jdRequirements: '',
    recruiterName: '',
    recruiterEmail: '',
    notes: '',
  };
}
