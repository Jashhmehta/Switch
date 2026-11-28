import type { ApplicationStatus } from '../models/application.model';
import type { JobSource, LegitStatus, RoleTrack, ScoreBreakdown } from '../models/job.model';

/**
 * The shape of one row of the v_jobs view.
 *
 * Hand written until `supabase gen types typescript` can be run against the
 * live schema, at which point this is replaced by database.types.ts and the
 * mapper below is pointed at the generated row type.
 */
export interface VJobRow {
  id: string;
  source: JobSource;
  source_site: string | null;
  role_track: RoleTrack;
  company: string;
  company_type: string | null;
  role_title: string;
  location: string | null;
  work_mode: string | null;
  experience_required: string | null;
  salary_range: string | null;
  posted_at: string | null;
  captured_at: string;
  apply_link: string | null;
  jd_raw: string | null;
  jd_responsibilities: string | null;
  jd_requirements: string | null;
  confidence_score: number | null;
  score_breakdown: ScoreBreakdown | null;
  why_fit: string | null;
  gaps: string | null;
  legit: LegitStatus | null;
  legit_note: string | null;
  is_active: boolean;
  last_checked_at: string | null;
  created_at: string;
  updated_at: string;
  application_id: string | null;
  application_status: ApplicationStatus | null;
  applied_at: string | null;
  next_follow_up_at: string | null;
  resume_id: string | null;
  recruiter_name: string | null;
  recruiter_email: string | null;
  is_applied: boolean;
  days_since_posted: number | null;
}
