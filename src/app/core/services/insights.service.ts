import { inject, Injectable } from '@angular/core';
import { startOfWeek } from 'date-fns';
import { supabase } from '../supabase/supabase.client';
import type { Database } from '../supabase/database.types';
import type { GapRow, InsightCounts, ResponseRateRow, WeekCount } from '../models/insights.model';
import type { JobSource, RoleTrack } from '../models/job.model';
import { toIsoDate } from '../utils/date.util';
import { ToastService } from './toast.service';

type ApplicationStatusEnum = Database['public']['Enums']['application_status'];

interface ResponseRateViewRow {
  source: JobSource;
  source_site: string | null;
  role_track: RoleTrack;
  applications: number;
  progressed: number;
  interviews: number;
  response_rate_pct: number | null;
}

interface GapViewRow {
  keyword: string;
  category: string | null;
  occurrences: number;
  se_count: number;
  ba_count: number;
}

@Injectable({ providedIn: 'root' })
export class InsightsService {
  private readonly toast = inject(ToastService);

  /** The four tiles. Counted in the database, not pulled down and tallied. */
  async counts(): Promise<InsightCounts> {
    const [jobs, applications, inProgress, progressed] = await Promise.all([
      this.count('jobs'),
      this.count('applications'),
      this.countApplicationsWhere(['screening', 'interview']),
      this.countApplicationsWhere(['screening', 'interview', 'offer', 'rejected', 'withdrawn']),
    ]);

    return {
      totalJobs: jobs,
      applied: applications,
      inProgress,
      totalApplications: applications,
      responseRatePct:
        applications === 0 ? null : Math.round((progressed / applications) * 1000) / 10,
    };
  }

  private async count(table: 'jobs' | 'applications'): Promise<number> {
    const { count, error } = await supabase
      .from(table)
      .select('id', { count: 'exact', head: true });
    if (error) {
      throw new Error(this.toast.fromError(`Could not count ${table}`, error));
    }
    return count ?? 0;
  }

  /** Anything other than still sitting at applied counts as a response. */
  private async countApplicationsWhere(statuses: ApplicationStatusEnum[]): Promise<number> {
    const { count, error } = await supabase
      .from('applications')
      .select('id', { count: 'exact', head: true })
      .in('status', statuses);
    if (error) {
      throw new Error(this.toast.fromError('Could not count applications', error));
    }
    return count ?? 0;
  }

  async responseRate(): Promise<ResponseRateRow[]> {
    const { data, error } = await supabase
      .from('v_response_rate')
      .select('*')
      .returns<ResponseRateViewRow[]>();

    if (error) {
      throw new Error(this.toast.fromError('Could not load the response rate', error));
    }
    return (data ?? [])
      .map((row) => ({
        source: row.source,
        sourceSite: row.source_site,
        roleTrack: row.role_track,
        applications: row.applications,
        progressed: row.progressed,
        interviews: row.interviews,
        responseRatePct: row.response_rate_pct,
      }))
      .sort((a, b) => b.applications - a.applications);
  }

  async gapReport(limit: number): Promise<GapRow[]> {
    const { data, error } = await supabase
      .from('v_gap_report')
      .select('*')
      .limit(limit)
      .returns<GapViewRow[]>();

    if (error) {
      throw new Error(this.toast.fromError('Could not load the gap report', error));
    }
    return (data ?? []).map((row) => ({
      keyword: row.keyword,
      category: row.category,
      occurrences: row.occurrences,
      seCount: row.se_count,
      baCount: row.ba_count,
    }));
  }

  /**
   * Applications per week. There is no view for this, so the applied dates are
   * read and bucketed here, by the Monday that starts each week.
   */
  async applicationsByWeek(): Promise<WeekCount[]> {
    const { data, error } = await supabase
      .from('applications')
      .select('applied_at')
      .order('applied_at', { ascending: true })
      .returns<{ applied_at: string }[]>();

    if (error) {
      throw new Error(this.toast.fromError('Could not load applications over time', error));
    }

    const byWeek = new Map<string, number>();
    for (const row of data ?? []) {
      const parsed = new Date(`${row.applied_at}T00:00:00`);
      if (Number.isNaN(parsed.getTime())) {
        continue;
      }
      const week = toIsoDate(startOfWeek(parsed, { weekStartsOn: 1 }));
      byWeek.set(week, (byWeek.get(week) ?? 0) + 1);
    }

    return [...byWeek.entries()]
      .map(([week, count]) => ({ week, count }))
      .sort((a, b) => a.week.localeCompare(b.week));
  }
}
