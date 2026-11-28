import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';

/** Placeholder. Filled in at build step 4 of the spec. */
@Component({
  selector: 'app-jobs-list-page',
  imports: [PageHeaderComponent],
  template: `
    <app-page-header title="Jobs" subtitle="Everything the sweeps captured" />
    <section class="card">
      <p class="muted">This screen is built at step 4 of the build order.</p>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobsListPage {}
