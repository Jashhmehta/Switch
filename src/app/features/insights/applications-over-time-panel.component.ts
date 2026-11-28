import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import type { ChartConfiguration } from 'chart.js';
import type { WeekCount } from '../../core/models/insights.model';
import { formatDate } from '../../core/utils/date.util';
import { prefersReducedMotion } from '../../shared/motion';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';

@Component({
  selector: 'app-applications-over-time-panel',
  imports: [BaseChartDirective, EmptyStateComponent],
  template: `
    <section class="card">
      <h2 class="card-title">Applications over time</h2>

      @if (weeks().length === 0) {
        <app-empty-state
          icon="show_chart"
          message="No applications yet. Once jobs start being marked as applied this shows how many go out each week."
        />
      } @else {
        <p class="lede t-secondary">
          Applications sent per week, counted from the Monday each week starts.
        </p>

        <div class="chart">
          <canvas baseChart type="line" [data]="chartData()" [options]="chartOptions"></canvas>
        </div>
      }
    </section>
  `,
  styleUrl: './panel-table.scss',
  styles: `
    .chart {
      height: 240px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApplicationsOverTimePanelComponent {
  readonly weeks = input.required<WeekCount[]>();

  protected readonly chartData = computed<ChartConfiguration<'line'>['data']>(() => {
    const weeks = this.weeks();
    return {
      labels: weeks.map((week) => formatDate(week.week, 'd MMM')),
      datasets: [
        {
          data: weeks.map((week) => week.count),
          borderColor: '#1a3c5e',
          backgroundColor: '#1a3c5e',
          borderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          // Straight segments: a smoothed line overshoots between weeks and
          // would show counts that were never recorded.
          tension: 0,
        },
      ],
    };
  });

  protected readonly chartOptions: ChartConfiguration<'line'>['options'] = {
    // CSS cannot reach a canvas, so the media query is honoured here.
    animation: prefersReducedMotion() ? false : undefined,
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { color: '#5b6673', font: { size: 11 } },
      },
      y: {
        beginAtZero: true,
        grid: { color: '#e7ebef', drawTicks: false },
        border: { display: false },
        ticks: {
          color: '#5b6673',
          font: { size: 11 },
          precision: 0,
          stepSize: 1,
        },
      },
    },
    plugins: {
      // One series, named by the panel title.
      legend: { display: false },
      tooltip: {
        callbacks: {
          title: (items) => `Week of ${items[0].label}`,
          label: (item) =>
            `${item.parsed.y} ${item.parsed.y === 1 ? 'application' : 'applications'}`,
        },
      },
    },
  };
}
