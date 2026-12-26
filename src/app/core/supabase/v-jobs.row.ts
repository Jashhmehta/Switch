import type { Database } from './database.types';
import type { ScoreBreakdown } from '../models/job.model';

type JobRow = Database['public']['Tables']['jobs']['Row'];
type ApplicationRow = Database['public']['Tables']['applications']['Row'];

/**
 * One row of the v_jobs view: every jobs column, plus the application columns
 * the view joins on.
 *
 * The view's shape is composed here from the generated table rows rather than
 * hand written, which keeps it from drifting away from the real columns.
 *
 * It is not `Tables<'v_jobs'>`, even though the generator now emits that:
 * Postgres cannot promise a view column is NOT NULL, so every field of the
 * generated view row is nullable and the whole domain model would go
 * nullable with it for no gain in truth.
 *
 * listing_url and found_by are omitted because v_jobs does not select them.
 * They live on the jobs table only, and JobsService fetches them alongside.
 */
export interface VJobRow extends Omit<JobRow, 'score_breakdown' | 'listing_url' | 'found_by'> {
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
