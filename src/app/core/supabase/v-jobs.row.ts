import type { Database } from './database.types';
import type { ScoreBreakdown } from '../models/job.model';

type JobRow = Database['public']['Tables']['jobs']['Row'];
type ApplicationRow = Database['public']['Tables']['applications']['Row'];

/**
 * One row of the v_jobs view: every jobs column, plus the application columns
 * the view joins on.
 *
 * The generated database.types.ts currently has an empty Views block, so the
 * view's shape is composed here from the generated table rows rather than
 * hand written, which keeps it from drifting away from the real columns. Once
 * views.sql has been run and the types regenerated, this whole file collapses
 * to `export type VJobRow = Tables<'v_jobs'>`.
 */
export interface VJobRow extends Omit<JobRow, 'score_breakdown'> {
  // Narrowed from the generated Json. mapJob validates before trusting it.
  score_breakdown: ScoreBreakdown | null;
  application_id: string | null;
  application_status: ApplicationRow['status'] | null;
  applied_at: string | null;
  next_follow_up_at: string | null;
  resume_id: string | null;
  recruiter_name: string | null;
  recruiter_email: string | null;
  is_applied: boolean;
  days_since_posted: number | null;
}
