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
};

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
  search: string;
  sort: JobSort;
}

export const DEFAULT_JOB_FILTERS: JobFilters = {
  track: 'all',
  freshness: '7',
  minScore: 'any',
  status: 'not_applied',
  source: 'all',
  search: '',
  sort: 'posted',
};
