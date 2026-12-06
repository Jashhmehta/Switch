import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import './chart-setup';
import {
  GENUINE_ACTION_BASELINE_PCT,
  KEY_SKILLS_CHAR_CAP,
  SUMMARY_CHAR_CAP,
  type KeywordTotal,
  type LatestRun,
  type MonthlyRow,
  type RecMix,
  type WeeklyTrend,
} from '../../core/models/naukri.model';
import { NaukriService } from '../../core/services/naukri.service';
import { ToastService } from '../../core/services/toast.service';
import { formatDate } from '../../core/utils/date.util';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';
import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { AppearancesChartComponent } from './appearances-chart.component';
import { DeltaChipComponent } from './delta-chip.component';
import { FunnelChartComponent } from './funnel-chart.component';
import { KeywordMixChartComponent } from './keyword-mix-chart.component';
import { MonthlyKeywordChartComponent } from './monthly-keyword-chart.component';
import { NaukriTileComponent } from './naukri-tile.component';
import { RecMixChartComponent } from './rec-mix-chart.component';

export type NaukriView = 'weekly' | 'monthly';

/**
 * Subtraction between two adjacent runs, for the handful of metrics
 * v_naukri_weekly_trend publishes no d_ column for. Every delta the view does
 * publish is read from it; this is not a second copy of that arithmetic, and
 * it is written once here rather than per tile.
 */
function diff(current: number | null, previous: number | null | undefined): number | null {
  if (current === null || previous === null || previous === undefined) return null;
  return Math.round((current - previous) * 100) / 100;
}

/** A number that may be absent, as something a person can read. */
function show(value: number | null, suffix = ''): string {
  return value === null ? 'Not captured' : `${value}${suffix}`;
}

@Component({
  selector: 'app-naukri-page',
  imports: [
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    PageHeaderComponent,
    EmptyStateComponent,
    SkeletonComponent,
    DeltaChipComponent,
    NaukriTileComponent,
    KeywordMixChartComponent,
    AppearancesChartComponent,
    RecMixChartComponent,
    FunnelChartComponent,
    MonthlyKeywordChartComponent,
  ],
  templateUrl: './naukri.page.html',
  styleUrl: './naukri.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NaukriPage {
  private readonly naukri = inject(NaukriService);
  private readonly toast = inject(ToastService);

  protected readonly view = signal<NaukriView>('weekly');

  protected readonly weeks = signal<WeeklyTrend[]>([]);
  protected readonly latest = signal<LatestRun | null>(null);
  protected readonly recMix = signal<RecMix[]>([]);
  protected readonly keywordTotals = signal<KeywordTotal[]>([]);
  protected readonly monthly = signal<MonthlyRow[]>([]);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  /** The keyword table flips between this run and every run. */
  protected readonly allTimeKeywords = signal(false);

  protected readonly formatDate = formatDate;
  protected readonly baseline = GENUINE_ACTION_BASELINE_PCT;
  protected readonly summaryCap = SUMMARY_CHAR_CAP;
  protected readonly keySkillsCap = KEY_SKILLS_CHAR_CAP;

  private readonly reloadToken = signal(0);

  constructor() {
    effect(() => {
      this.reloadToken();
      void this.load();
    });
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const data = await this.naukri.load();
      this.weeks.set(data.weeks);
      this.latest.set(data.latest);
      this.recMix.set(data.recMix);
      this.keywordTotals.set(data.keywordTotals);
      this.monthly.set(data.monthly);
    } catch (cause) {
      this.error.set(
        cause instanceof Error
          ? cause.message
          : 'Could not load the Naukri history. Check the connection and try again.',
      );
    } finally {
      this.loading.set(false);
    }
  }

  protected reload(): void {
    this.reloadToken.update((n) => n + 1);
  }

  // ------------------------------------------------------------- the runs

  /** The run everything on the weekly view is about. */
  protected readonly current = computed<WeeklyTrend | null>(() => {
    const weeks = this.weeks();
    return weeks.length > 0 ? weeks[weeks.length - 1] : null;
  });

  private readonly previous = computed<WeeklyTrend | null>(() => {
    const weeks = this.weeks();
    return weeks.length > 1 ? weeks[weeks.length - 2] : null;
  });

  protected readonly hasRuns = computed(() => this.weeks().length > 0);
  protected readonly hasTrend = computed(() => this.weeks().length > 1);

  protected readonly runCountLine = computed(() => {
    const count = this.weeks().length;
    if (count === 0) return null;
    const word = count === 1 ? 'run' : 'runs';
    return `${count} ${word}, latest ${formatDate(this.current()?.weekOf ?? null)}`;
  });

  // -------------------------------------------- what Naukri thinks he is

  protected readonly classification = computed(
    () => this.current()?.classifiedAs ?? 'Not classified in this run',
  );

  /**
   * A change in classification is the single most important thing this page
   * can report, so it is stated rather than left for the reader to spot.
   */
  protected readonly classificationChanged = computed(() => {
    const now = this.current()?.classifiedAs ?? null;
    const before = this.previous()?.classifiedAs ?? null;
    if (!this.hasTrend() || now === null || before === null) return false;
    return now !== before;
  });

  protected readonly previousClassification = computed(() => this.previous()?.classifiedAs ?? null);

  protected readonly onTargetKeywordPct = computed(() =>
    show(this.current()?.onTargetKeywordPct ?? null, '%'),
  );

  protected readonly dOnTargetKeywordPct = computed(() =>
    diff(this.current()?.onTargetKeywordPct ?? null, this.previous()?.onTargetKeywordPct),
  );

  protected readonly recsOnTargetPct = computed(() =>
    show(this.current()?.recsOnTargetPct ?? null, '%'),
  );

  protected readonly dRecsOnTargetPct = computed(() => this.current()?.dRecsOnTargetPct ?? null);

  // ----------------------------------------------------------- the tiles

  protected readonly appearances = computed(() => show(this.current()?.searchAppearances ?? null));

  /**
   * The window is part of the number: a 90 day figure beside a 7 day one with
   * neither labelled is misleading, so all three are named here.
   */
  protected readonly appearancesNote = computed(() => {
    const week = this.current();
    if (!week) return null;
    const parts = [
      week.appearances7d === null ? null : `7d ${week.appearances7d}`,
      week.appearances30d === null ? null : `30d ${week.appearances30d}`,
      week.appearances90d === null ? null : `90d ${week.appearances90d}`,
    ].filter((part): part is string => part !== null);
    return parts.length > 0 ? parts.join(' · ') : 'Window not recorded';
  });

  protected readonly recruiterActions = computed(() =>
    show(this.current()?.recruiterActions ?? null),
  );
  protected readonly profileViews = computed(() => show(this.current()?.profileViews ?? null));

  protected readonly genuineActionRate = computed(() =>
    show(this.current()?.genuineActionRate ?? null, '%'),
  );

  protected readonly genuineActionNote = computed(
    () =>
      `Historical baseline is around ${GENUINE_ACTION_BASELINE_PCT}%, so ${GENUINE_ACTION_BASELINE_PCT * 2}% is a small move, not a win.`,
  );

  protected readonly invitesReceived = computed(() =>
    show(this.current()?.invitesReceived ?? null),
  );
  protected readonly dInvitesReceived = computed(() =>
    diff(this.current()?.invitesReceived ?? null, this.previous()?.invitesReceived),
  );

  protected readonly invitesOnTarget = computed(() =>
    show(this.current()?.invitesOnTarget ?? null),
  );
  protected readonly dInvitesOnTarget = computed(() =>
    diff(this.current()?.invitesOnTarget ?? null, this.previous()?.invitesOnTarget),
  );

  protected readonly applicationsSent = computed(() =>
    show(this.current()?.applicationsSent ?? null),
  );
  protected readonly dApplicationsSent = computed(() =>
    diff(this.current()?.applicationsSent ?? null, this.previous()?.applicationsSent),
  );

  protected readonly applicationsViewed = computed(() =>
    show(this.current()?.applicationsViewed ?? null),
  );
  protected readonly dApplicationsViewed = computed(() =>
    diff(this.current()?.applicationsViewed ?? null, this.previous()?.applicationsViewed),
  );

  protected readonly responses = computed(() => show(this.current()?.responses ?? null));
  protected readonly dResponses = computed(() =>
    diff(this.current()?.responses ?? null, this.previous()?.responses),
  );

  protected readonly completeness = computed(() =>
    show(this.current()?.completenessPct ?? null, '%'),
  );

  // ------------------------------------------------------ detail sections

  protected readonly keywords = computed(() => {
    const rows = [...(this.latest()?.keywords ?? [])];
    return rows.sort((a, b) => (b.hits ?? 0) - (a.hits ?? 0));
  });

  protected readonly keywordTotalsSorted = computed(() =>
    [...this.keywordTotals()].sort((a, b) => b.totalHits - a.totalHits),
  );

  protected readonly recommendations = computed(() => this.latest()?.recommendations ?? []);

  protected readonly recommendationLine = computed(() => {
    const rows = this.recommendations();
    if (rows.length === 0) return null;
    const onTarget = rows.filter((row) => row.isOnTarget).length;
    return `${onTarget} of ${rows.length} on target`;
  });

  protected readonly invites = computed(() => this.latest()?.invites ?? []);
  protected readonly applications = computed(() => this.latest()?.applications ?? []);
  protected readonly suggestions = computed(() => this.latest()?.suggestions ?? []);
  protected readonly fixes = computed(() => this.latest()?.snapshot.topFixes ?? []);
  protected readonly snapshot = computed(() => this.latest()?.snapshot ?? null);

  protected readonly verdict = computed(() => this.current()?.verdict ?? null);

  /** The key skills order is diagnostic, so each chip carries its position. */
  protected readonly keySkills = computed(() => this.snapshot()?.keySkills ?? []);

  protected readonly keySkillsChars = computed(() => {
    const skills = this.keySkills();
    if (skills.length === 0) return null;
    return skills.join(', ').length;
  });

  protected text(value: string | null | undefined): string {
    return value === null || value === undefined || value.trim().length === 0
      ? 'Not captured in this run'
      : value;
  }

  protected async copyFix(fix: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(fix);
      this.toast.info('Copied.');
    } catch {
      this.toast.error('Could not copy. Select the text and copy it by hand.');
    }
  }

  // ---------------------------------------------------------- monthly view

  protected readonly monthlyRows = computed(() => this.monthly());
  protected readonly monthlyNeedsMore = computed(() => this.monthly().length < 2);
}
