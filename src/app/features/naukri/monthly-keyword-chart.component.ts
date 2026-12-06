import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import type { ChartConfiguration } from 'chart.js';
import type { MonthlyRow } from '../../core/models/naukri.model';
import { formatDate } from '../../core/utils/date.util';
import { prefersReducedMotion } from '../../shared/motion';
import { ChartThemeService } from './chart-theme';

/**
 * The keyword mix by month, as the on-target share.
 *
 * v_naukri_monthly publishes on_target_keyword_pct and not the two hit
 * counts, so this is the published figure rather than a second monthly roll
 * up computed here. One bar per month, oldest first.
 */
@Component({
  selector: 'app-monthly-keyword-chart',
  imports: [BaseChartDirective],
  template: `
    <section class="card">
      <h2 class="card-title">On-target keyword share by month</h2>
      <div class="chart" [style.height.px]="height()">
        <canvas baseChart type="bar" [data]="data()" [options]="options()"></canvas>
      </div>
      @if (months().length < 2) {
        <p class="note t-secondary">
          One month of data. A month on month shape needs a few more weekly runs.
        </p>
      }
    </section>
  `,
  styles: `
    .note {
      margin: var(--space-3) 0 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonthlyKeywordChartComponent {
  readonly months = input.required<MonthlyRow[]>();

  private readonly theme = inject(ChartThemeService);

  /** Oldest first: the view hands them back newest first, for its table. */
  private readonly ordered = computed(() =>
    [...this.months()].sort((a, b) => a.month.localeCompare(b.month)),
  );

  protected readonly height = computed(() => (this.ordered().length < 2 ? 200 : 260));

  protected readonly data = computed<ChartConfiguration<'bar'>['data']>(() => {
    const months = this.ordered();
    const palette = this.theme.palette();
    return {
      labels: months.map((month) => formatDate(month.month, 'MMM yyyy')),
      datasets: [
        {
          label: 'On target',
          data: months.map((month) => month.onTargetKeywordPct ?? 0),
          backgroundColor: palette.onTarget,
          borderRadius: 4,
          maxBarThickness: 64,
        },
      ],
    };
  });

  protected readonly options = computed<ChartConfiguration<'bar'>['options']>(() => {
    const palette = this.theme.palette();
    return {
      animation: prefersReducedMotion() ? false : undefined,
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          grid: { display: false },
          border: { color: palette.grid },
          ticks: { color: palette.muted, font: { size: 11 } },
        },
        y: {
          beginAtZero: true,
          max: 100,
          grid: { color: palette.grid, drawTicks: false },
          border: { display: false },
          ticks: { color: palette.muted, font: { size: 11 }, callback: (v) => `${v}%` },
        },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label: (item) => `${item.parsed.y}% of keyword hits on target` },
        },
      },
    };
  });
}
