import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageHeaderComponent } from '../../shared/ui/page-header.component';

/** Placeholder. Filled in at build step 7 of the spec. */
@Component({
  selector: 'app-profile-page',
  imports: [PageHeaderComponent],
  template: `
    <app-page-header
      title="Profile"
      subtitle="The stored facts that later drive resume generation"
    />
    <section class="card">
      <p class="muted">This screen is built at step 7 of the build order.</p>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePage {}
