import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import './chart-setup';
import {
  LOW_SAMPLE_THRESHOLD,
  type GapRow,
  type InsightCounts,
  type ResponseRateRow,
  type WeekCount,
} from '../../core/models/insights.model';
import { InsightsService } from '../../core/services/insights.service';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';
import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { StatTileComponent } from '../../shared/ui/stat-tile.component';
import { ApplicationsOverTimePanelComponent } from './applications-over-time-panel.component';
import { GapReportPanelComponent } from './gap-report-panel.component';
import { ResponseRatePanelComponent } from './response-rate-panel.component';

const GAP_REPORT_LIMIT = 20;

@Component({
  selector: 'app-insights-page',
  imports: [
    MatButtonModule,
    PageHeaderComponent,
    EmptyStateComponent,
    SkeletonComponent,
    StatTileComponent,
    ResponseRatePanelComponent,
    GapReportPanelComponent,
    ApplicationsOverTimePanelComponent,
  ],
  templateUrl: './insights.page.html',
  styleUrl: './insights.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InsightsPage {
  private readonly insights = inject(InsightsService);

  protected readonly counts = signal<InsightCounts | null>(null);
  protected readonly responseRate = signal<ResponseRateRow[]>([]);
  protected readonly gaps = signal<GapRow[]>([]);
  protected readonly weeks = signal<WeekCount[]>([]);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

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
      const [counts, responseRate, gaps, weeks] = await Promise.all([
        this.insights.counts(),
        this.insights.responseRate(),
        this.insights.gapReport(GAP_REPORT_LIMIT),
        this.insights.applicationsByWeek(),
      ]);
      this.counts.set(counts);
      this.responseRate.set(responseRate);
      this.gaps.set(gaps);
      this.weeks.set(weeks);
    } catch (cause) {
      this.error.set(
        cause instanceof Error
          ? cause.message
          : 'Could not load insights. Check the connection and try again.',
      );
    } finally {
      this.loading.set(false);
    }
  }

  protected reload(): void {
    this.reloadToken.update((n) => n + 1);
  }

  /**
   * Tiles read as "nothing recorded" rather than as a zero, so an empty
   * database never looks like a measured result.
   */
  private tile(value: number | undefined): string {
    return value === undefined || value === 0 ? 'None yet' : String(value);
  }

  protected readonly tileTotalJobs = computed(() => this.tile(this.counts()?.totalJobs));
  protected readonly tileApplied = computed(() => this.tile(this.counts()?.applied));
  protected readonly tileInProgress = computed(() => this.tile(this.counts()?.inProgress));

  protected readonly tileResponseRate = computed(() => {
    const rate = this.counts()?.responseRatePct;
    return rate === null || rate === undefined ? 'Not yet' : `${rate}%`;
  });

  protected readonly responseRateNote = computed(() => {
    const counts = this.counts();
    if (!counts || counts.totalApplications === 0) {
      return 'No applications yet';
    }
    const word = counts.totalApplications === 1 ? 'application' : 'applications';
    const sample = counts.totalApplications < LOW_SAMPLE_THRESHOLD ? ', low sample' : '';
    return `From ${counts.totalApplications} ${word}${sample}`;
  });
}
