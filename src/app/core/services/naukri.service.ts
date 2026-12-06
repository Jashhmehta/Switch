import { inject, Injectable } from '@angular/core';
import { supabase } from '../supabase/supabase.client';
import type {
  Invite,
  Keyword,
  KeywordTotal,
  LatestRun,
  MonthlyRow,
  NaukriApplication,
  Recommendation,
  RecMix,
  WeeklyTrend,
} from '../models/naukri.model';
import { ToastService } from './toast.service';

/** Everything the page needs, loaded in one pass. */
export interface NaukriData {
  weeks: WeeklyTrend[];
  latest: LatestRun | null;
  recMix: RecMix[];
  keywordTotals: KeywordTotal[];
  monthly: MonthlyRow[];
}

interface TrendRow {
  id: string | null;
  week_of: string | null;
  classified_as: string | null;
  completeness_pct: number | null;
  d_completeness: number | null;
  search_appearances: number | null;
  d_appearances: number | null;
  appearances_7d: number | null;
  appearances_30d: number | null;
  appearances_90d: number | null;
  recruiter_actions: number | null;
  d_recruiter_actions: number | null;
  profile_views: number | null;
  d_profile_views: number | null;
  on_target_hits: number | null;
  off_target_hits: number | null;
  on_target_keyword_pct: number | null;
  recs_on_target_pct: number | null;
  d_recs_on_target_pct: number | null;
  invites_received: number | null;
  invites_on_target: number | null;
  applications_sent: number | null;
  applications_viewed: number | null;
  responses: number | null;
  genuine_action_rate: number | null;
  d_genuine_action_rate: number | null;
  profile_updated_at: string | null;
  resume_uploaded_at: string | null;
  verdict: string | null;
}

function mapTrend(row: TrendRow): WeeklyTrend {
  return {
    id: row.id ?? '',
    weekOf: row.week_of ?? '',
    classifiedAs: row.classified_as,
    completenessPct: row.completeness_pct,
    dCompleteness: row.d_completeness,
    searchAppearances: row.search_appearances,
    dAppearances: row.d_appearances,
    appearances7d: row.appearances_7d,
    appearances30d: row.appearances_30d,
    appearances90d: row.appearances_90d,
    recruiterActions: row.recruiter_actions,
    dRecruiterActions: row.d_recruiter_actions,
    profileViews: row.profile_views,
    dProfileViews: row.d_profile_views,
    onTargetHits: row.on_target_hits,
    offTargetHits: row.off_target_hits,
    onTargetKeywordPct: row.on_target_keyword_pct,
    recsOnTargetPct: row.recs_on_target_pct,
    dRecsOnTargetPct: row.d_recs_on_target_pct,
    invitesReceived: row.invites_received,
    invitesOnTarget: row.invites_on_target,
    applicationsSent: row.applications_sent,
    applicationsViewed: row.applications_viewed,
    responses: row.responses,
    genuineActionRate: row.genuine_action_rate,
    dGenuineActionRate: row.d_genuine_action_rate,
    profileUpdatedAt: row.profile_updated_at,
    resumeUploadedAt: row.resume_uploaded_at,
    verdict: row.verdict,
  };
}

/**
 * The embedded select that brings the latest run and all five of its child
 * tables down in ONE request, rather than one per section of the page.
 */
const LATEST_SELECT = `
  id, week_of, headline, headline_chars, key_skills, key_skills_count, summary_chars,
  it_skills_count, projects_present, current_industry, department, role_category, job_role,
  preferred_locations, expected_salary, notice_period, visibility, subscription,
  subscription_expiry, appearances_period, top_fixes,
  naukri_keywords ( rank, keyword, hits, is_on_target ),
  naukri_recommendations (
    rank, role_title, company, experience_range, salary_range, location, posting_age,
    match_pct, is_on_target, off_target_class
  ),
  naukri_invites (
    received_on, recruiter, company, role_title, location, salary_band, employer_type,
    category, is_on_target
  ),
  naukri_applications ( applied_on, company, role_title, status_text, is_on_target ),
  naukri_suggestions ( suggestion )
`;

interface LatestRow {
  id: string;
  week_of: string;
  headline: string | null;
  headline_chars: number | null;
  key_skills: string[] | null;
  key_skills_count: number | null;
  summary_chars: number | null;
  it_skills_count: number | null;
  projects_present: boolean | null;
  current_industry: string | null;
  department: string | null;
  role_category: string | null;
  job_role: string | null;
  preferred_locations: string[] | null;
  expected_salary: string | null;
  notice_period: string | null;
  visibility: string | null;
  subscription: string | null;
  subscription_expiry: string | null;
  appearances_period: string | null;
  top_fixes: string[] | null;
  naukri_keywords: {
    rank: number | null;
    keyword: string;
    hits: number | null;
    is_on_target: boolean | null;
  }[];
  naukri_recommendations: {
    rank: number | null;
    role_title: string | null;
    company: string | null;
    experience_range: string | null;
    salary_range: string | null;
    location: string | null;
    posting_age: string | null;
    match_pct: number | null;
    is_on_target: boolean | null;
    off_target_class: string | null;
  }[];
  naukri_invites: {
    received_on: string | null;
    recruiter: string | null;
    company: string | null;
    role_title: string | null;
    location: string | null;
    salary_band: string | null;
    employer_type: string | null;
    category: string | null;
    is_on_target: boolean | null;
  }[];
  naukri_applications: {
    applied_on: string | null;
    company: string | null;
    role_title: string | null;
    status_text: string | null;
    is_on_target: boolean | null;
  }[];
  naukri_suggestions: { suggestion: string }[];
}

function byRank<T extends { rank: number | null }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => (a.rank ?? 9999) - (b.rank ?? 9999));
}

function mapLatest(row: LatestRow): LatestRun {
  const keywords: Keyword[] = byRank(row.naukri_keywords).map((k) => ({
    rank: k.rank,
    keyword: k.keyword,
    hits: k.hits,
    isOnTarget: k.is_on_target,
  }));

  const recommendations: Recommendation[] = byRank(row.naukri_recommendations).map((r) => ({
    rank: r.rank,
    roleTitle: r.role_title,
    company: r.company,
    experienceRange: r.experience_range,
    salaryRange: r.salary_range,
    location: r.location,
    postingAge: r.posting_age,
    matchPct: r.match_pct,
    isOnTarget: r.is_on_target,
    offTargetClass: r.off_target_class,
  }));

  const invites: Invite[] = row.naukri_invites.map((i) => ({
    receivedOn: i.received_on,
    recruiter: i.recruiter,
    company: i.company,
    roleTitle: i.role_title,
    location: i.location,
    salaryBand: i.salary_band,
    employerType: i.employer_type,
    category: i.category,
    isOnTarget: i.is_on_target,
  }));

  const applications: NaukriApplication[] = row.naukri_applications.map((a) => ({
    appliedOn: a.applied_on,
    company: a.company,
    roleTitle: a.role_title,
    statusText: a.status_text,
    isOnTarget: a.is_on_target,
  }));

  return {
    id: row.id,
    weekOf: row.week_of,
    snapshot: {
      headline: row.headline,
      headlineChars: row.headline_chars,
      keySkills: row.key_skills,
      keySkillsCount: row.key_skills_count,
      summaryChars: row.summary_chars,
      itSkillsCount: row.it_skills_count,
      projectsPresent: row.projects_present,
      currentIndustry: row.current_industry,
      department: row.department,
      roleCategory: row.role_category,
      jobRole: row.job_role,
      preferredLocations: row.preferred_locations,
      expectedSalary: row.expected_salary,
      noticePeriod: row.notice_period,
      visibility: row.visibility,
      subscription: row.subscription,
      subscriptionExpiry: row.subscription_expiry,
      appearancesPeriod: row.appearances_period,
      topFixes: row.top_fixes,
    },
    keywords,
    recommendations,
    invites,
    applications,
    suggestions: row.naukri_suggestions.map((s) => s.suggestion),
  };
}

/** Read only. The weekly audit skill is the only thing that writes here. */
@Injectable({ providedIn: 'root' })
export class NaukriService {
  private readonly toast = inject(ToastService);

  async load(): Promise<NaukriData> {
    const [weeks, latest, recMix, keywordTotals, monthly] = await Promise.all([
      this.weeks(),
      this.latest(),
      this.recMix(),
      this.keywordTotals(),
      this.monthly(),
    ]);
    return { weeks, latest, recMix, keywordTotals, monthly };
  }

  /** Oldest first, which is the order every chart plots in. */
  private async weeks(): Promise<WeeklyTrend[]> {
    const { data, error } = await supabase
      .from('v_naukri_weekly_trend')
      .select('*')
      .order('week_of', { ascending: true })
      .returns<TrendRow[]>();
    if (error) {
      throw new Error(this.toast.fromError('Could not load the Naukri history', error));
    }
    return (data ?? []).map(mapTrend);
  }

  private async latest(): Promise<LatestRun | null> {
    const { data, error } = await supabase
      .from('naukri_weekly')
      .select(LATEST_SELECT)
      .order('week_of', { ascending: false })
      .limit(1)
      .maybeSingle<LatestRow>();
    if (error) {
      throw new Error(this.toast.fromError('Could not load the latest Naukri run', error));
    }
    return data ? mapLatest(data) : null;
  }

  private async recMix(): Promise<RecMix[]> {
    const { data, error } = await supabase
      .from('v_naukri_rec_mix')
      .select('week_of, bucket, recs')
      .order('week_of', { ascending: true })
      .returns<{ week_of: string | null; bucket: string | null; recs: number | null }[]>();
    if (error) {
      throw new Error(this.toast.fromError('Could not load the recommendation mix', error));
    }
    return (data ?? []).map((row) => ({
      weekOf: row.week_of ?? '',
      bucket: row.bucket ?? 'unclassified',
      recs: row.recs ?? 0,
    }));
  }

  private async keywordTotals(): Promise<KeywordTotal[]> {
    const { data, error } = await supabase
      .from('v_naukri_keyword_totals')
      .select('keyword, is_on_target, weeks_seen, total_hits, last_seen')
      .returns<
        {
          keyword: string | null;
          is_on_target: boolean | null;
          weeks_seen: number | null;
          total_hits: number | null;
          last_seen: string | null;
        }[]
      >();
    if (error) {
      throw new Error(this.toast.fromError('Could not load the keyword totals', error));
    }
    return (data ?? []).map((row) => ({
      keyword: row.keyword ?? '',
      isOnTarget: row.is_on_target,
      weeksSeen: row.weeks_seen ?? 0,
      totalHits: row.total_hits ?? 0,
      lastSeen: row.last_seen,
    }));
  }

  private async monthly(): Promise<MonthlyRow[]> {
    const { data, error } = await supabase
      .from('v_naukri_monthly')
      .select('*')
      .order('month', { ascending: false })
      .returns<
        {
          month: string | null;
          runs: number | null;
          avg_search_appearances: number | null;
          recruiter_actions: number | null;
          profile_views: number | null;
          invites_received: number | null;
          invites_on_target: number | null;
          applications_sent: number | null;
          applications_viewed: number | null;
          responses: number | null;
          avg_recs_on_target_pct: number | null;
          avg_genuine_action_rate: number | null;
          on_target_keyword_pct: number | null;
        }[]
      >();
    if (error) {
      throw new Error(this.toast.fromError('Could not load the monthly totals', error));
    }
    return (data ?? []).map((row) => ({
      month: row.month ?? '',
      runs: row.runs ?? 0,
      avgSearchAppearances: row.avg_search_appearances,
      recruiterActions: row.recruiter_actions,
      profileViews: row.profile_views,
      invitesReceived: row.invites_received,
      invitesOnTarget: row.invites_on_target,
      applicationsSent: row.applications_sent,
      applicationsViewed: row.applications_viewed,
      responses: row.responses,
      avgRecsOnTargetPct: row.avg_recs_on_target_pct,
      avgGenuineActionRate: row.avg_genuine_action_rate,
      onTargetKeywordPct: row.on_target_keyword_pct,
    }));
  }
}
