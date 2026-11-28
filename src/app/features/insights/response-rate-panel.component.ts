import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import type { Chart, ChartConfiguration, Plugin } from 'chart.js';
import { LOW_SAMPLE_THRESHOLD, type ResponseRateRow } from '../../core/models/insights.model';
import { JOB_SOURCE_LABELS, ROLE_TRACK_LABELS } from '../../core/models/job.model';
import { prefersReducedMotion } from '../../shared/motion';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';

const SERIES = '#1a3c5e';
const MUTED = '#7d8894';

@Component({
  selector: 'app-response-rate-panel',
  imports: [BaseChartDirective, EmptyStateComponent],
  template: `
    <section class="card">
      <h2 class="card-title">Response rate by source</h2>

      @if (rows().length === 0) {
        <app-empty-state
          icon="query_stats"
          message="No applications yet, so there is nothing to compare. This fills in once jobs start being marked as applied."
        />
      } @else {
        <p class="lede t-secondary">
          The share of applications that moved past applied. Each bar is labelled with the number of
          applications it is computed from.
        </p>

        <div class="chart" [style.height.px]="chartHeight()">
          <canvas
            baseChart
            type="bar"
            [data]="chartData()"
            [options]="chartOptions"
            [plugins]="chartPlugins"
          ></canvas>
        </div>

        @if (hasLowSample()) {
          <p class="low-sample t-secondary">
            Greyed bars are a low sample: fewer than
            {{ threshold }} applications, so the rate says more about the sample than about the
            source.
          </p>
        }

        <table class="data">
          <caption class="sr-only">
            Response rate by source, as a table
          </caption>
          <thead>
            <tr>
              <th scope="col">Source</th>
              <th scope="col">Applications</th>
              <th scope="col">Progressed</th>
              <th scope="col">Interviews</th>
              <th scope="col">Rate</th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track label(row)) {
              <tr>
                <td data-label="Source">{{ label(row) }}</td>
                <td data-label="Applications" class="t-tabular">
                  {{ row.applications }}
                </td>
                <td data-label="Progressed" class="t-tabular">
                  {{ row.progressed }}
                </td>
                <td data-label="Interviews" class="t-tabular">
                  {{ row.interviews }}
                </td>
                <td data-label="Rate" class="t-tabular">
                  {{ row.responseRatePct ?? 0 }}%
                  @if (row.applications < threshold) {
                    <span class="flag">low sample</span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>
  `,
  styleUrl: './panel-table.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResponseRatePanelComponent {
  readonly rows = input.required<ResponseRateRow[]>();

  protected readonly threshold = LOW_SAMPLE_THRESHOLD;

  /** One row per bar, so the panel grows with the data instead of squashing. */
  protected readonly chartHeight = computed(() => Math.max(140, this.rows().length * 36 + 48));

  protected readonly hasLowSample = computed(() =>
    this.rows().some((row) => row.applications < LOW_SAMPLE_THRESHOLD),
  );

  /** Full name, for the table and the tooltip. */
  protected label(row: ResponseRateRow): string {
    const source = row.sourceSite ?? JOB_SOURCE_LABELS[row.source];
    return `${source}, ${ROLE_TRACK_LABELS[row.roleTrack]}`;
  }

  /**
   * Short name for the chart axis. The full track name clips at phone width,
   * and the table below carries the unabbreviated version.
   */
  protected chartLabel(row: ResponseRateRow): string {
    const source = row.sourceSite ?? JOB_SOURCE_LABELS[row.source];
    return `${source}, ${row.roleTrack}`;
  }

  protected readonly chartData = computed<ChartConfiguration<'bar'>['data']>(() => {
    const rows = this.rows();
    return {
      labels: rows.map((row) => this.chartLabel(row)),
      datasets: [
        {
          data: rows.map((row) => row.responseRatePct ?? 0),
          backgroundColor: rows.map((row) =>
            row.applications < LOW_SAMPLE_THRESHOLD ? MUTED : SERIES,
          ),
          borderRadius: 4,
          borderSkipped: 'start',
          barThickness: 18,
        },
      ],
    };
  });

  /**
   * Writes the application count at the end of each bar. A datalabels plugin
   * would be another dependency, and the spec allows none, so this does the
   * one thing that is needed.
   */
  protected readonly chartPlugins: Plugin<'bar'>[] = [
    {
      id: 'barCountLabels',
      afterDatasetsDraw: (chart: Chart<'bar'>) => {
        const rows = this.rows();
        const meta = chart.getDatasetMeta(0);
        const { ctx } = chart;
        ctx.save();
        ctx.font =
          '600 11px -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
        ctx.fillStyle = '#5b6673';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        meta.data.forEach((bar, index) => {
          const row = rows[index];
          if (!row) {
            return;
          }
          const plural = row.applications === 1 ? 'application' : 'applications';
          ctx.fillText(`${row.applications} ${plural}`, bar.x + 8, bar.y);
        });
        ctx.restore();
      },
    },
  ];

  protected readonly chartOptions: ChartConfiguration<'bar'>['options'] = {
    // CSS cannot reach a canvas, so the media query is honoured here.
    animation: prefersReducedMotion() ? false : undefined,
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    layout: { padding: { right: 56 } },
    scales: {
      x: {
        beginAtZero: true,
        max: 100,
        grid: { color: '#e7ebef', drawTicks: false },
        border: { display: false },
        ticks: { color: '#5b6673', font: { size: 11 }, callback: (v) => `${v}%` },
      },
      y: {
        grid: { display: false },
        border: { display: false },
        ticks: { color: '#14181d', font: { size: 12 } },
      },
    },
    plugins: {
      // One series, so the title carries identity and no legend is needed.
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (item) => {
            const row = this.rows()[item.dataIndex];
            const sample = row.applications < LOW_SAMPLE_THRESHOLD ? ', low sample' : '';
            return `${row.responseRatePct ?? 0}% of ${row.applications} applications${sample}`;
          },
        },
      },
    },
  };
}
