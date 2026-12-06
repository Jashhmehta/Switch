/**
 * The Naukri audit's shapes.
 *
 * Everything here is read-only: the weekly audit skill is the only writer.
 * Deltas and percentages are NOT computed here. They come down from
 * v_naukri_weekly_trend and v_naukri_monthly, so the arithmetic lives in one
 * place and the page cannot disagree with the database about it.
 */

/** One week, with its deltas against the week before it. */
export interface WeeklyTrend {
  id: string;
  weekOf: string;
  classifiedAs: string | null;
  completenessPct: number | null;
  dCompleteness: number | null;
  searchAppearances: number | null;
  dAppearances: number | null;
  appearances7d: number | null;
  appearances30d: number | null;
  appearances90d: number | null;
  recruiterActions: number | null;
  dRecruiterActions: number | null;
  profileViews: number | null;
  dProfileViews: number | null;
  onTargetHits: number | null;
  offTargetHits: number | null;
  onTargetKeywordPct: number | null;
  recsOnTargetPct: number | null;
  dRecsOnTargetPct: number | null;
  invitesReceived: number | null;
  invitesOnTarget: number | null;
  applicationsSent: number | null;
  applicationsViewed: number | null;
  responses: number | null;
  genuineActionRate: number | null;
  dGenuineActionRate: number | null;
  profileUpdatedAt: string | null;
  resumeUploadedAt: string | null;
  verdict: string | null;
}

/** The profile as the audit saw it. Every field is optional on purpose: the
 * first run was migrated from the Google Sheet and carries almost none of it. */
export interface ProfileSnapshot {
  headline: string | null;
  headlineChars: number | null;
  keySkills: string[] | null;
  keySkillsCount: number | null;
  summaryChars: number | null;
  itSkillsCount: number | null;
  projectsPresent: boolean | null;
  currentIndustry: string | null;
  department: string | null;
  roleCategory: string | null;
  jobRole: string | null;
  preferredLocations: string[] | null;
  expectedSalary: string | null;
  noticePeriod: string | null;
  visibility: string | null;
  subscription: string | null;
  subscriptionExpiry: string | null;
  appearancesPeriod: string | null;
  topFixes: string[] | null;
}

export interface Keyword {
  rank: number | null;
  keyword: string;
  hits: number | null;
  isOnTarget: boolean | null;
}

export interface KeywordTotal {
  keyword: string;
  isOnTarget: boolean | null;
  weeksSeen: number;
  totalHits: number;
  lastSeen: string | null;
}

export interface Recommendation {
  rank: number | null;
  roleTitle: string | null;
  company: string | null;
  experienceRange: string | null;
  salaryRange: string | null;
  location: string | null;
  postingAge: string | null;
  matchPct: number | null;
  isOnTarget: boolean | null;
  offTargetClass: string | null;
}

export interface Invite {
  receivedOn: string | null;
  recruiter: string | null;
  company: string | null;
  roleTitle: string | null;
  location: string | null;
  salaryBand: string | null;
  employerType: string | null;
  category: string | null;
  isOnTarget: boolean | null;
}

export interface NaukriApplication {
  appliedOn: string | null;
  company: string | null;
  roleTitle: string | null;
  statusText: string | null;
  isOnTarget: boolean | null;
}

/** The latest run and its children, fetched in one request. */
export interface LatestRun {
  id: string;
  weekOf: string;
  snapshot: ProfileSnapshot;
  keywords: Keyword[];
  recommendations: Recommendation[];
  invites: Invite[];
  applications: NaukriApplication[];
  suggestions: string[];
}

/** One recommendation bucket in one week. */
export interface RecMix {
  weekOf: string;
  bucket: string;
  recs: number;
}

export interface MonthlyRow {
  month: string;
  runs: number;
  avgSearchAppearances: number | null;
  recruiterActions: number | null;
  profileViews: number | null;
  invitesReceived: number | null;
  invitesOnTarget: number | null;
  applicationsSent: number | null;
  applicationsViewed: number | null;
  responses: number | null;
  avgRecsOnTargetPct: number | null;
  avgGenuineActionRate: number | null;
  onTargetKeywordPct: number | null;
}

/**
 * Which way is good.
 *
 * Up is not always good: applications sent rising is not a win when half of
 * them were off target, so that one carries no colour at all rather than a
 * green that would be read as praise.
 */
export type Direction = 'up-good' | 'down-good' | 'neutral';

export type DeltaTone = 'good' | 'bad' | 'flat' | 'none';

export function deltaTone(delta: number | null, direction: Direction): DeltaTone {
  if (delta === null) return 'none';
  if (delta === 0) return 'flat';
  if (direction === 'neutral') return 'flat';
  const rising = delta > 0;
  return (direction === 'up-good') === rising ? 'good' : 'bad';
}

/** "+12", "-3", "0". Never a bare minus sign standing in for no data. */
export function formatDelta(delta: number | null, suffix = ''): string | null {
  if (delta === null) return null;
  const rounded = Math.round(delta * 100) / 100;
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded}${suffix}`;
}

/**
 * The historical baseline for genuine_action_rate. Around one percent, so two
 * percent is a small move rather than a result worth celebrating.
 */
export const GENUINE_ACTION_BASELINE_PCT = 1;

/** Naukri's own caps on the two fields that have them. */
export const SUMMARY_CHAR_CAP = 1000;
export const KEY_SKILLS_CHAR_CAP = 250;
