import type { JobSource, RoleTrack } from './job.model';

/** One row of v_response_rate. */
export interface ResponseRateRow {
  source: JobSource;
  sourceSite: string | null;
  roleTrack: RoleTrack;
  applications: number;
  progressed: number;
  interviews: number;
  responseRatePct: number | null;
}

/** One row of v_gap_report. */
export interface GapRow {
  keyword: string;
  category: string | null;
  occurrences: number;
  seCount: number;
  baCount: number;
}

export interface WeekCount {
  /** Monday of the week, as yyyy-MM-dd. */
  week: string;
  count: number;
}

export interface InsightCounts {
  totalJobs: number;
  applied: number;
  inProgress: number;
  responseRatePct: number | null;
  totalApplications: number;
}

/**
 * Below this many applications a rate says more about the sample than about
 * the source, so it is shown greyed with a low sample note rather than hidden.
 */
export const LOW_SAMPLE_THRESHOLD = 5;
