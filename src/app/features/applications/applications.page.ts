import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';

/** Placeholder. Filled in at build step 6 of the spec. */
@Component({
  selector: 'app-applications-page',
  imports: [PageHeaderComponent],
  template: `
    <app-page-header title="Applications" subtitle="What has been sent, and what needs chasing" />
    <section class="card">
      <p class="muted">This screen is built at step 6 of the build order.</p>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApplicationsPage {}
