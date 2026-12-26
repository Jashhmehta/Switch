import type { Database } from '../supabase/database.types';
import type { FoundBy, JobSource, RoleTrack } from './job.model';

// Taken from the generated enum so a change in the database shows up here as a
// compile error rather than as a wrong string at runtime.
export type ApplicationStatus = Database['public']['Enums']['application_status'];

/** The statuses that still count as live, used by the jobs list status filter. */
export const ACTIVE_STATUSES: readonly ApplicationStatus[] = [
  'applied',
  'screening',
  'interview',
  'offer',
];

export const APPLICATION_STATUS_LABELS: Readonly<Record<ApplicationStatus, string>> = {
  applied: 'Applied',
  screening: 'Screening',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
};

/** What the application dialog collects. */
export interface ApplicationInput {
  status: ApplicationStatus;
  appliedAt: string; // yyyy-MM-dd
  recruiterName: string | null;
  recruiterEmail: string | null;
  nextFollowUpAt: string | null; // yyyy-MM-dd
  notes: string | null;
}

/** One row of the applications table on /applications. */
export interface ApplicationRow {
  applicationId: string;
  jobId: string;
  company: string;
  roleTitle: string;
  roleTrack: RoleTrack;
  status: ApplicationStatus;
  appliedAt: string;
  nextFollowUpAt: string | null;
  source: JobSource;
  sourceSite: string | null;
  /** Where the posting lives, so an applied job still shows its origin. */
  applyLink: string | null;
  listingUrl: string | null;
  foundBy: FoundBy | null;
  recruiterName: string | null;
  recruiterEmail: string | null;
  mailDrafted: boolean;
}

/** How many days the follow up is pushed out by. */
export const FOLLOW_UP_INTERVAL_DAYS = 7;
