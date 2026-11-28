import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';

/** Placeholder. Filled in at build step 8 of the spec. */
@Component({
  selector: 'app-insights-page',
  imports: [PageHeaderComponent],
  template: `
    <app-page-header title="Insights" subtitle="Counts, response rate by source, gap report" />
    <section class="card">
      <p class="muted">This screen is built at step 8 of the build order.</p>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InsightsPage {}
