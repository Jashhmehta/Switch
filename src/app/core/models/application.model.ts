import type { Database } from '../supabase/database.types';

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
