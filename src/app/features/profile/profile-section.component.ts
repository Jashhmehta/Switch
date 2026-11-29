import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/**
 * One collapsible section of the profile. The page is a single scrolling
 * column of these, not tabs, so everything stays findable with ctrl+F.
 */
@Component({
  selector: 'app-profile-section',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <section class="section card" [class.collapsed]="!open()">
      <h2 class="heading">
        <button
          type="button"
          class="toggle"
          [attr.aria-expanded]="open()"
          [attr.aria-controls]="bodyId()"
          (click)="open.set(!open())"
        >
          <mat-icon class="chevron" aria-hidden="true">
            {{ open() ? 'expand_more' : 'chevron_right' }}
          </mat-icon>
          <span class="title">{{ title() }}</span>
          @if (count() !== null) {
            <span class="count">{{ count() }}</span>
          }
        </button>
      </h2>

      @if (open()) {
        <div class="body" [id]="bodyId()">
          @if (warning()) {
            <p class="warning" role="status">
              <mat-icon aria-hidden="true">warning</mat-icon>
              <span>{{ warning() }}</span>
            </p>
          }
          <ng-content />
        </div>
      }
    </section>
  `,
  styleUrl: './profile-section.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileSectionComponent {
  readonly title = input.required<string>();
  /** Shown beside the title for repeating sections. Null hides it. */
  readonly count = input<number | null>(null);
  /** A sentence shown at the top of the body, for a likely mistake. */
  readonly warning = input<string | null>(null);
  readonly open = model<boolean>(true);

  protected bodyId(): string {
    return `section-${this.title()
      .toLowerCase()
      .replace(/[^a-z]+/g, '-')}`;
  }
}
