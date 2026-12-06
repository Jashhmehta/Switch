import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import type { Chart, ChartConfiguration, Plugin } from 'chart.js';
import type { WeeklyTrend } from '../../core/models/naukri.model';
import { prefersReducedMotion } from '../../shared/motion';
import { ChartThemeService } from './chart-theme';

interface Step {
  label: string;
  value: number;
}

/**
 * The latest run, from being found to being answered.
 *
 * A plain horizontal bar set, not a funnel graphic: the stages are not
 * measured over the same window, so a shape that implies one number flowing
 * into the next would be a lie dressed as a diagram. The caption says so.
 */
@Component({
  selector: 'app-funnel-chart',
  imports: [BaseChartDirective],
  template: `
    <section class="card">
      <h2 class="card-title">Latest run, end to end</h2>
      <div class="chart" [style.height.px]="height()">
        <canvas
          baseChart
          type="bar"
          [data]="data()"
          [options]="options()"
          [plugins]="plugins"
        ></canvas>
      </div>
      <p class="note t-secondary">
        {{ windowNote() }} The stages are not all counted over the same window, so read each bar as
        its own number rather than as a share of the one above it.
      </p>
    </section>
  `,
  styles: `
    .note {
      margin: var(--space-3) 0 0;
      max-width: 70ch;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FunnelChartComponent {
  readonly week = input.required<WeeklyTrend>();
  readonly appearancesPeriod = input<string | null>(null);

  private readonly theme = inject(ChartThemeService);

  protected readonly steps = computed<Step[]>(() => {
    const week = this.week();
    return [
      { label: 'Search appearances', value: week.searchAppearances ?? 0 },
      { label: 'Recruiter actions', value: week.recruiterActions ?? 0 },
      { label: 'Invites received', value: week.invitesReceived ?? 0 },
      { label: 'Applications sent', value: week.applicationsSent ?? 0 },
      { label: 'Applications viewed', value: week.applicationsViewed ?? 0 },
      { label: 'Responses', value: week.responses ?? 0 },
    ];
  });

  protected readonly height = computed(() => this.steps().length * 34 + 24);

  protected readonly windowNote = computed(() => {
    const period = this.appearancesPeriod();
    return period ? `Appearances are ${period.toLowerCase()}.` : '';
  });

  protected readonly data = computed<ChartConfiguration<'bar'>['data']>(() => {
    const steps = this.steps();
    const palette = this.theme.palette();
    return {
      labels: steps.map((step) => step.label),
      datasets: [
        {
          data: steps.map((step) => step.value),
          backgroundColor: palette.series,
          borderRadius: 4,
          borderSkipped: 'start',
          barThickness: 18,
        },
      ],
    };
  });

  /**
   * Writes the number at the end of each bar. Appearances dwarf responses, so
   * without this the short bars are unreadable and a zero is invisible.
   */
  protected readonly plugins: Plugin<'bar'>[] = [
    {
      id: 'naukriFunnelLabels',
      afterDatasetsDraw: (chart: Chart<'bar'>) => {
        const steps = this.steps();
        const palette = this.theme.palette();
        const meta = chart.getDatasetMeta(0);
        const { ctx } = chart;
        ctx.save();
        ctx.font =
          '600 11px -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
        ctx.fillStyle = palette.muted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        meta.data.forEach((bar, index) => {
          const step = steps[index];
          if (!step) return;
          ctx.fillText(String(step.value), bar.x + 8, bar.y);
        });
        ctx.restore();
      },
    },
  ];

  protected readonly options = computed<ChartConfiguration<'bar'>['options']>(() => {
    const palette = this.theme.palette();
    return {
      animation: prefersReducedMotion() ? false : undefined,
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { right: 56 } },
      scales: {
        x: {
          beginAtZero: true,
          grid: { color: palette.grid, drawTicks: false },
          border: { display: false },
          ticks: { color: palette.muted, font: { size: 11 } },
        },
        y: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: palette.text, font: { size: 12 } },
        },
      },
      plugins: { legend: { display: false } },
    };
  });
}
