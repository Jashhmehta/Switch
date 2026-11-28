export type ApplicationStatus =
  'applied' | 'screening' | 'interview' | 'offer' | 'rejected' | 'withdrawn';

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
