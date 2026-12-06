import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import type { ChartConfiguration } from 'chart.js';
import type { WeeklyTrend } from '../../core/models/naukri.model';
import { formatDate } from '../../core/utils/date.util';
import { prefersReducedMotion } from '../../shared/motion';
import { ChartThemeService } from './chart-theme';

/**
 * Search appearances against recruiter actions.
 *
 * Two lines on one x-axis and, deliberately, two y-axes would be wrong here:
 * appearances run in the thousands and actions in the tens, so the second
 * axis is left off and the actions line is read against its own tooltip
 * rather than against a scale that would silently rescale itself each week.
 */
@Component({
  selector: 'app-appearances-chart',
  imports: [BaseChartDirective],
  template: `
    <section class="card">
      <h2 class="card-title">Appearances and recruiter actions</h2>

      @if (weeks().length < 2) {
        <p class="t-secondary">
          A trend needs at least two runs. The next weekly audit draws this line.
        </p>
      } @else {
        <div class="chart">
          <canvas baseChart type="line" [data]="data()" [options]="options()"></canvas>
        </div>
      }
    </section>
  `,
  styles: `
    .chart {
      height: 240px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppearancesChartComponent {
  readonly weeks = input.required<WeeklyTrend[]>();

  private readonly theme = inject(ChartThemeService);

  protected readonly data = computed<ChartConfiguration<'line'>['data']>(() => {
    const weeks = this.weeks();
    const palette = this.theme.palette();
    return {
      labels: weeks.map((week) => formatDate(week.weekOf, 'd MMM')),
      datasets: [
        {
          label: 'Search appearances',
          data: weeks.map((week) => week.searchAppearances ?? 0),
          borderColor: palette.series,
          backgroundColor: palette.series,
          borderWidth: 2,
          pointRadius: 4,
          tension: 0.2,
        },
        {
          label: 'Recruiter actions',
          data: weeks.map((week) => week.recruiterActions ?? 0),
          borderColor: palette.offTarget,
          backgroundColor: palette.offTarget,
          borderWidth: 2,
          borderDash: [5, 4],
          pointRadius: 4,
          pointStyle: 'rectRot',
          tension: 0.2,
        },
      ],
    };
  });

  protected readonly options = computed<ChartConfiguration<'line'>['options']>(() => {
    const palette = this.theme.palette();
    return {
      animation: prefersReducedMotion() ? false : undefined,
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: {
          grid: { display: false },
          border: { color: palette.grid },
          ticks: { color: palette.muted, font: { size: 11 } },
        },
        y: {
          beginAtZero: true,
          grid: { color: palette.grid, drawTicks: false },
          border: { display: false },
          ticks: { color: palette.muted, font: { size: 11 }, precision: 0 },
        },
      },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: { color: palette.text, boxWidth: 10, boxHeight: 10, usePointStyle: true },
        },
      },
    };
  });
}
