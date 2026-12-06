import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import type { ChartConfiguration } from 'chart.js';
import type { WeeklyTrend } from '../../core/models/naukri.model';
import { formatDate } from '../../core/utils/date.util';
import { prefersReducedMotion } from '../../shared/motion';
import { ChartThemeService } from './chart-theme';

/**
 * The drift detector, and the reason this page exists.
 *
 * What Naukri thinks he is shows up here first: when the recommender
 * reclassified the profile as an AI engineer, presales left the search
 * keywords entirely. On target against off target, week by week.
 */
@Component({
  selector: 'app-keyword-mix-chart',
  imports: [BaseChartDirective],
  template: `
    <section class="card">
      <h2 class="card-title">Keyword mix</h2>
      <p class="lede t-secondary">
        The keywords recruiters actually found him by. On target means presales, pre-sales
        consultant, solution engineering and the rest of the target vocabulary. This is where a
        reclassification shows first.
      </p>

      <div class="chart" [style.height.px]="height()">
        <canvas baseChart type="bar" [data]="data()" [options]="options()"></canvas>
      </div>

      @if (weeks().length < 2) {
        <p class="note t-secondary">
          One run so far, so this is a reading rather than a trend. Drift shows from the second run
          on.
        </p>
      }
    </section>
  `,
  styles: `
    .lede {
      margin: 0 0 var(--space-4);
      max-width: 70ch;
    }
    .note {
      margin: var(--space-3) 0 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KeywordMixChartComponent {
  readonly weeks = input.required<WeeklyTrend[]>();

  private readonly theme = inject(ChartThemeService);

  /** Wider than the other charts, and taller: this is the headline chart. */
  protected readonly height = computed(() => (this.weeks().length < 2 ? 220 : 300));

  protected readonly data = computed<ChartConfiguration<'bar'>['data']>(() => {
    const weeks = this.weeks();
    const palette = this.theme.palette();
    return {
      labels: weeks.map((week) => formatDate(week.weekOf, 'd MMM')),
      datasets: [
        {
          label: 'On target',
          data: weeks.map((week) => week.onTargetHits ?? 0),
          backgroundColor: palette.onTarget,
          borderRadius: 4,
          // A surface-coloured gap between stacked segments, so the boundary
          // is visible without a border colour that changes with the theme.
          borderColor: palette.surface,
          borderWidth: { top: 2, right: 0, bottom: 0, left: 0 },
          maxBarThickness: 64,
        },
        {
          label: 'Off target',
          data: weeks.map((week) => week.offTargetHits ?? 0),
          backgroundColor: palette.offTarget,
          borderRadius: 4,
          borderColor: palette.surface,
          borderWidth: { top: 2, right: 0, bottom: 0, left: 0 },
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
          stacked: true,
          grid: { display: false },
          border: { color: palette.grid },
          ticks: { color: palette.muted, font: { size: 11 } },
        },
        y: {
          stacked: true,
          beginAtZero: true,
          grid: { color: palette.grid, drawTicks: false },
          border: { display: false },
          ticks: { color: palette.muted, font: { size: 11 }, precision: 0 },
          title: { display: true, text: 'Keyword hits', color: palette.muted },
        },
      },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: { color: palette.text, boxWidth: 10, boxHeight: 10, usePointStyle: true },
        },
        tooltip: {
          callbacks: {
            label: (item) => `${item.dataset.label}: ${item.parsed.y} hits`,
          },
        },
      },
    };
  });
}
