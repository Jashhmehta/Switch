import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import type { ChartConfiguration } from 'chart.js';
import type { RecMix } from '../../core/models/naukri.model';
import { formatDate } from '../../core/utils/date.util';
import { prefersReducedMotion } from '../../shared/motion';
import { ChartThemeService } from './chart-theme';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';

const ON_TARGET_BUCKET = 'on target';

/**
 * What Naukri recommends him, split by what kind of role it is.
 *
 * A creep back toward GenAI or development shows as that band growing, which
 * is the same reclassification the keyword mix catches, seen from the other
 * side: keywords are what recruiters search, recommendations are what the
 * recommender believes.
 */
@Component({
  selector: 'app-rec-mix-chart',
  imports: [BaseChartDirective, EmptyStateComponent],
  template: `
    <section class="card">
      <h2 class="card-title">Recommendation mix</h2>

      @if (rows().length === 0) {
        <app-empty-state
          icon="recommend"
          message="No recommendations have been captured yet. The audit stores the 25 roles Naukri recommends, and this splits them by what kind of role they are."
        />
      } @else {
        <div class="chart">
          <canvas baseChart type="bar" [data]="data()" [options]="options()"></canvas>
        </div>
        @if (weekCount() < 2) {
          <p class="note t-secondary">
            One run so far. A band growing week on week is the signal to watch.
          </p>
        }
      }
    </section>
  `,
  styles: `
    .chart {
      height: 260px;
    }
    .note {
      margin: var(--space-3) 0 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecMixChartComponent {
  readonly rows = input.required<RecMix[]>();

  private readonly theme = inject(ChartThemeService);

  private readonly weeks = computed(() =>
    [...new Set(this.rows().map((row) => row.weekOf))].sort(),
  );

  protected readonly weekCount = computed(() => this.weeks().length);

  /** Alphabetical, with on target always first. */
  private readonly buckets = computed(() => {
    const names = [...new Set(this.rows().map((row) => row.bucket))];
    const rest = names.filter((name) => name !== ON_TARGET_BUCKET).sort();
    return names.includes(ON_TARGET_BUCKET) ? [ON_TARGET_BUCKET, ...rest] : rest;
  });

  /**
   * Colour follows the bucket, never its rank, so a week where one class
   * happens to be larger does not repaint every other band. The ramp index is
   * the bucket's position among the off-target classes, which is stable.
   */
  private colour(bucket: string): string {
    const palette = this.theme.palette();
    if (bucket === ON_TARGET_BUCKET) return palette.onTarget;
    const ramp = [palette.offTarget, palette.series, palette.muted, palette.accent];
    const position = this.buckets()
      .filter((name) => name !== ON_TARGET_BUCKET)
      .indexOf(bucket);
    return ramp[Math.max(0, position) % ramp.length];
  }

  protected readonly data = computed<ChartConfiguration<'bar'>['data']>(() => {
    const weeks = this.weeks();
    const rows = this.rows();
    const palette = this.theme.palette();
    return {
      labels: weeks.map((week) => formatDate(week, 'd MMM')),
      datasets: this.buckets().map((bucket) => ({
        label: bucket,
        data: weeks.map(
          (week) => rows.find((row) => row.weekOf === week && row.bucket === bucket)?.recs ?? 0,
        ),
        backgroundColor: this.colour(bucket),
        borderRadius: 4,
        borderColor: palette.surface,
        borderWidth: { top: 2, right: 0, bottom: 0, left: 0 },
        maxBarThickness: 64,
      })),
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
          title: { display: true, text: 'Recommendations', color: palette.muted },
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
