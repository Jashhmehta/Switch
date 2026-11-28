import type { Database } from '../supabase/database.types';

type ResumeRow = Database['public']['Tables']['resumes']['Row'];

/** PHASE B. The table and this shape exist so the seam is real, not guessed. */
export interface Resume {
  id: string;
  jobId: string | null;
  label: string;
  content: ResumeRow['content'];
  keywordCoverage: ResumeRow['keyword_coverage'];
  unsupportedClaims: ResumeRow['unsupported_claims'];
  model: string | null;
  pdfPath: string | null;
  generatedAt: string;
}

/** The copy shown on the disabled button, kept in one place. */
export const RESUME_PHASE_B_TOOLTIP = 'Available in a later phase';
