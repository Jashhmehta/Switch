import { inject, Injectable, signal } from '@angular/core';
import { supabase } from '../supabase/supabase.client';
import type { VJobRow } from '../supabase/v-jobs.row';
import { ACTIVE_STATUSES } from '../models/application.model';
import {
  FOUND_BY_SOURCES,
  isFoundBy,
  type FoundBy,
  type Job,
  type JobFilters,
  type ScoreBreakdown,
} from '../models/job.model';
import { reasonLabel } from '../dismissal-reasons';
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

/**
 * listing_url and found_by live on the jobs table and v_jobs does not select
 * them, so they are fetched in one extra request per list and merged in by
 * id rather than one request per card.
 */
interface JobExtras {
  listingUrl: string | null;
  foundBy: FoundBy | null;
}

interface JobExtrasRow {
  id: string;
  listing_url: string | null;
  found_by: string | null;
}

const NO_EXTRAS: JobExtras = { listingUrl: null, foundBy: null };

function readExtras(row: JobExtrasRow): JobExtras {
  return {
    listingUrl: row.listing_url,
    // A plain text column, so the value is checked rather than cast.
    foundBy: isFoundBy(row.found_by) ? row.found_by : null,
  };
}

/** Maps one v_jobs row to the domain model. The only mapping in the app. */
export function mapJob(row: VJobRow, extras: JobExtras = NO_EXTRAS): Job {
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
    listingUrl: extras.listingUrl,
    foundBy: extras.foundBy,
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
   * Bumped by every write that changes what the lists should show.
   *
   * Undo is offered on a toast, which outlives the page that raised it: the
   * job detail page is already gone by the time it is clicked, so its own
   * reload cannot run and the list was left showing a count it knew to be
   * wrong. Anything displaying jobs reads this, so a write refreshes the
   * screen the user is actually on, wherever it was started from.
   */
  private readonly changes = signal(0);
  readonly version = this.changes.asReadonly();

  private changed(): void {
    this.changes.update((n) => n + 1);
  }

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
    if (filters.foundBy !== 'all') {
      // v_jobs has no found_by column to filter on, but the generated column
      // is a pure function of source, so the equivalent filter is expressible
      // without touching the view.
      query = query.in('source', [...FOUND_BY_SOURCES[filters.foundBy]]);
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

  /**
   * The two columns v_jobs does not carry, keyed by job id. One request for
   * the whole list; an empty list of ids skips it entirely.
   */
  private async extrasFor(ids: string[]): Promise<Map<string, JobExtras>> {
    if (ids.length === 0) {
      return new Map();
    }
    const { data, error } = await supabase
      .from('jobs')
      .select('id, listing_url, found_by')
      .in('id', ids)
      .returns<JobExtrasRow[]>();

    if (error) {
      // The list is still worth showing without the badge and the listing
      // link, so this is reported and not thrown.
      this.toast.fromError('Could not load where these jobs came from', error);
      return new Map();
    }
    return new Map((data ?? []).map((row) => [row.id, readExtras(row)]));
  }

  private async withExtras(rows: VJobRow[]): Promise<Job[]> {
    const extras = await this.extrasFor(rows.map((row) => row.id));
    return rows.map((row) => mapJob(row, extras.get(row.id) ?? NO_EXTRAS));
  }

  /** The list proper: dismissed jobs are left out. */
  async list(filters: JobFilters): Promise<Job[]> {
    const { data, error } = await this.filtered(filters)
      .is('dismissed_at', null)
      .returns<VJobRow[]>();
    if (error) {
      throw new Error(this.toast.fromError('Could not load jobs', error));
    }
    return this.withExtras(data ?? []);
  }

  /**
   * How many jobs each sweep found, all time. Counted on the jobs table,
   * which is where the generated column lives. Head requests, so only the
   * count comes back over the wire.
   */
  async countsByFoundBy(): Promise<Record<FoundBy, number>> {
    const keys: FoundBy[] = ['claude', 'muse'];
    const results = await Promise.all(
      keys.map((key) =>
        supabase.from('jobs').select('id', { count: 'exact', head: true }).eq('found_by', key),
      ),
    );

    const counts: Record<FoundBy, number> = { claude: 0, muse: 0, other: 0 };
    results.forEach((result, index) => {
      if (result.error) {
        this.toast.fromError('Could not count jobs by source', result.error);
        return;
      }
      counts[keys[index]] = result.count ?? 0;
    });
    return counts;
  }

  /**
   * Everything dismissed, deliberately NOT narrowed by the filter bar.
   * "Dismissed (12)" has to mean twelve: the point of this list is reviewing
   * what has been rejected and taking back a mistake, and a job filtered out
   * of view is exactly the one that would be missed. Newest first.
   */
  async listDismissed(): Promise<Job[]> {
    const { data, error } = await supabase
      .from('v_jobs')
      .select('*')
      .not('dismissed_at', 'is', null)
      .order('dismissed_at', { ascending: false })
      .returns<VJobRow[]>();
    if (error) {
      throw new Error(this.toast.fromError('Could not load dismissed jobs', error));
    }
    return this.withExtras(data ?? []);
  }

  /**
   * Hides a job and records WHY, in one transaction.
   *
   * Two writes, and both matter. job_feedback is the queryable history, one
   * row per dismissal event. jobs.dismissed_reason gets the readable label
   * and detail, because the scheduled sweeps read that column directly over a
   * 45 day window to learn what to stop capturing: leaving it null and
   * keeping the reason only in job_feedback would break them silently.
   *
   * Returns the feedback row's id so Undo can take back that one row rather
   * than wiping the job's whole dismissal history.
   */
  async dismiss(jobId: string, code: string, detail: string | null): Promise<string> {
    const { data, error } = await supabase.rpc('dismiss_job', {
      p_job_id: jobId,
      p_reason_code: code,
      p_reason_label: reasonLabel(code),
      p_reason_detail: detail ?? undefined,
    });
    if (error) {
      throw new Error(this.toast.fromError('Could not hide this job', error));
    }
    this.changed();
    return data;
  }

  /**
   * Undo. Clears the job, and deletes the one feedback row being taken back
   * when the caller has it in hand. A restore from the dismissed list has no
   * particular row to delete, so it leaves the history alone.
   */
  async restore(jobId: string, feedbackId?: string | null): Promise<void> {
    const { error } = await supabase.rpc('restore_job', {
      p_job_id: jobId,
      p_feedback_id: feedbackId ?? undefined,
    });
    if (error) {
      throw new Error(this.toast.fromError('Could not restore this job', error));
    }
    this.changed();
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
    if (!data) {
      return null;
    }
    const extras = await this.extrasFor([data.id]);
    return mapJob(data, extras.get(data.id) ?? NO_EXTRAS);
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
