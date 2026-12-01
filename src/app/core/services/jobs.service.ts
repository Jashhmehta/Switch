import { inject, Injectable } from '@angular/core';
import { supabase } from '../supabase/supabase.client';
import type { VJobRow } from '../supabase/v-jobs.row';
import { ACTIVE_STATUSES } from '../models/application.model';
import type { Job, JobFilters, ScoreBreakdown } from '../models/job.model';
import { toIsoDate } from '../utils/date.util';
import { ToastService } from './toast.service';

/**
 * score_breakdown is jsonb, so the database cannot promise its shape. This
 * checks before the value is trusted, and drops a malformed one rather than
 * letting the score panel render NaN.
 */
function readScoreBreakdown(value: unknown): ScoreBreakdown | null {
  if (value === null || typeof value !== 'object') {
    return null;
  }
  const candidate = value as Record<string, unknown>;
  const numeric = ['requirements', 'experience', 'competition', 'blockers'];
  if (!numeric.every((key) => typeof candidate[key] === 'number')) {
    return null;
  }
  return value as ScoreBreakdown;
}

/** Maps one v_jobs row to the domain model. The only mapping in the app. */
export function mapJob(row: VJobRow): Job {
  return {
    id: row.id,
    source: row.source,
    sourceSite: row.source_site,
    roleTrack: row.role_track,
    company: row.company,
    companyType: row.company_type,
    roleTitle: row.role_title,
    location: row.location,
    workMode: row.work_mode,
    experienceRequired: row.experience_required,
    salaryRange: row.salary_range,
    postedAt: row.posted_at,
    capturedAt: row.captured_at,
    applyLink: row.apply_link,
    jdResponsibilities: row.jd_responsibilities,
    jdRequirements: row.jd_requirements,
    jdRaw: row.jd_raw,
    confidenceScore: row.confidence_score,
    scoreBreakdown: readScoreBreakdown(row.score_breakdown),
    whyFit: row.why_fit,
    gaps: row.gaps,
    legit: row.legit,
    legitNote: row.legit_note,
    isActive: row.is_active,
    isApplied: row.is_applied,
    applicationId: row.application_id,
    applicationStatus: row.application_status,
    appliedAt: row.applied_at,
    daysSincePosted: row.days_since_posted,
    dismissedAt: row.dismissed_at,
    dismissedReason: row.dismissed_reason,
    addedByUser: row.added_by_user,
  };
}

/** An ISO date N days before today, for the freshness windows. */
function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - days);
  return toIsoDate(d);
}

/** PostgREST treats these as syntax inside an or() filter. */
function sanitiseSearch(term: string): string {
  return term.replace(/[,()%*\\]/g, ' ').trim();
}

@Injectable({ providedIn: 'root' })
export class JobsService {
  private readonly toast = inject(ToastService);

  /**
   * Everything the filter bar asks for, except whether a job is dismissed.
   * Shared so the visible list and the hidden one cannot drift apart: a count
   * of "8 hidden" has to mean eight of the jobs you are actually looking at.
   */
  private filtered(filters: JobFilters) {
    let query = supabase.from('v_jobs').select('*');

    if (filters.track !== 'all') {
      query = query.eq('role_track', filters.track);
    }
    if (filters.source !== 'all') {
      query = query.eq('source', filters.source);
    }
    if (filters.freshness !== 'any') {
      // coalesce(posted_at, captured_at::date) >= cutoff, written the only way
      // PostgREST can express it. A job whose posting stated no date still
      // shows up under a freshness window, judged by when it was captured,
      // while its pill keeps reading "Date not stated".
      const cutoff = isoDaysAgo(Number(filters.freshness));
      query = query.or(`posted_at.gte.${cutoff},and(posted_at.is.null,captured_at.gte.${cutoff})`);
    }
    if (filters.minScore !== 'any') {
      query = query.gte('confidence_score', Number(filters.minScore));
    }

    switch (filters.status) {
      case 'not_applied':
        query = query.is('application_id', null);
        break;
      case 'applied':
        query = query.not('application_id', 'is', null);
        break;
      case 'active':
        query = query.in('application_status', [...ACTIVE_STATUSES]);
        break;
      case 'all':
        break;
    }

    const term = sanitiseSearch(filters.search);
    if (term.length > 0) {
      query = query.or(`company.ilike.%${term}%,role_title.ilike.%${term}%`);
    }

    switch (filters.sort) {
      case 'posted':
        // Null posted dates sort last, then fall back to capture order so the
        // undated jobs are at least sensibly arranged among themselves.
        query = query
          .order('posted_at', { ascending: false, nullsFirst: false })
          .order('captured_at', { ascending: false });
        break;
      case 'score':
        query = query.order('confidence_score', {
          ascending: false,
          nullsFirst: false,
        });
        break;
      case 'captured':
        query = query.order('captured_at', { ascending: false });
        break;
    }

    return query;
  }

  /** The list proper: dismissed jobs are left out. */
  async list(filters: JobFilters): Promise<Job[]> {
    const { data, error } = await this.filtered(filters)
      .is('dismissed_at', null)
      .returns<VJobRow[]>();
    if (error) {
      throw new Error(this.toast.fromError('Could not load jobs', error));
    }
    return (data ?? []).map(mapJob);
  }

  /** The same filters, but only what has been dismissed. */
  async listDismissed(filters: JobFilters): Promise<Job[]> {
    const { data, error } = await this.filtered(filters)
      .not('dismissed_at', 'is', null)
      .returns<VJobRow[]>();
    if (error) {
      throw new Error(this.toast.fromError('Could not load hidden jobs', error));
    }
    return (data ?? []).map(mapJob);
  }

  /**
   * Hides a job without deleting it. The reason is optional and is only ever
   * offered after the fact, so it can never stand in the way.
   */
  async dismiss(id: string, reason: string | null): Promise<void> {
    const { error } = await supabase
      .from('jobs')
      .update({ dismissed_at: new Date().toISOString(), dismissed_reason: reason })
      .eq('id', id);
    if (error) {
      throw new Error(this.toast.fromError('Could not hide this job', error));
    }
  }

  /** Undo. Clears the reason too, so a restored job carries no stale note. */
  async restore(id: string): Promise<void> {
    const { error } = await supabase
      .from('jobs')
      .update({ dismissed_at: null, dismissed_reason: null })
      .eq('id', id);
    if (error) {
      throw new Error(this.toast.fromError('Could not restore this job', error));
    }
  }

  async getById(id: string): Promise<Job | null> {
    const { data, error } = await supabase
      .from('v_jobs')
      .select('*')
      .eq('id', id)
      .maybeSingle<VJobRow>();

    if (error) {
      throw new Error(this.toast.fromError('Could not load the job', error));
    }
    return data ? mapJob(data) : null;
  }

  /** Counts by application status, with 'not_applied' for jobs with none. */
  async countsByStatus(): Promise<Record<string, number>> {
    const { data, error } = await supabase
      .from('v_jobs')
      .select('application_status')
      .returns<Pick<VJobRow, 'application_status'>[]>();

    if (error) {
      throw new Error(this.toast.fromError('Could not count jobs', error));
    }

    const counts: Record<string, number> = {};
    for (const row of data ?? []) {
      const key = row.application_status ?? 'not_applied';
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  }
}
