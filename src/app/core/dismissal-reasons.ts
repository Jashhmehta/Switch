/**
 * Why a job was dismissed.
 *
 * A new reason code has to be added in TWO places and nowhere else:
 *   1. this list, and
 *   2. the job_feedback_reason_code_check constraint in the database
 *      (see supabase/dismissal_feedback.sql).
 * The dropdown, and the human-readable text written into
 * jobs.dismissed_reason, both read from here.
 *
 * The codes are a text column with a check constraint rather than a Postgres
 * enum on purpose: codes will be added as we learn what is actually wrong
 * with the sweep data, and extending a check constraint is one migration,
 * while extending an enum a view depends on is not.
 */
export interface DismissalReason {
  readonly code: string;
  readonly label: string;
}

export const DISMISSAL_REASONS: readonly DismissalReason[] = [
  { code: 'scraped_or_fake', label: 'Listing looks scraped or not a real opening' },
  { code: 'experience_too_high', label: 'Wants more experience than I have' },
  { code: 'wrong_role_type', label: 'Wrong kind of role (AI/ML/dev, not pre-sales or BA)' },
  { code: 'source_not_credible', label: 'Source site is not credible' },
  { code: 'platform_or_domain_gate', label: 'Mandatory platform or domain I do not have' },
  { code: 'location_or_mode', label: 'Location or work mode does not work' },
  { code: 'pay_too_low', label: 'Pay below my range' },
  { code: 'company_reputation', label: 'Company reviews or reputation are poor' },
  { code: 'jd_too_vague', label: 'Job description too vague to act on' },
  { code: 'duplicate_listing', label: 'Duplicate of another listing' },
  { code: 'posting_expired', label: 'Posting already expired or closed' },
  { code: 'other', label: 'Other' },
] as const;

/** The code whose detail box is mandatory: "Other" on its own says nothing. */
export const REASON_REQUIRING_DETAIL = 'other';

export const REASON_DETAIL_MAX = 500;

export function reasonLabel(code: string): string {
  return DISMISSAL_REASONS.find((reason) => reason.code === code)?.label ?? code;
}
