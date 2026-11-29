import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import type { Profile } from '../../core/models/profile.model';
import { valueOf } from '../../shared/list-ops';

@Component({
  selector: 'app-personal-details-section',
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <form class="grid" (submit)="$event.preventDefault()">
      <mat-form-field appearance="outline">
        <mat-label>Full name</mat-label>
        <input
          matInput
          [value]="profile().fullName"
          (input)="patch.emit({ fullName: read($event) })"
          autocomplete="name"
        />
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Email</mat-label>
        <input
          matInput
          type="email"
          [value]="profile().email"
          (input)="patch.emit({ email: read($event) })"
          autocomplete="email"
        />
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Phone</mat-label>
        <input
          matInput
          type="tel"
          [value]="profile().phone"
          (input)="patch.emit({ phone: read($event) })"
          autocomplete="tel"
        />
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Location</mat-label>
        <input
          matInput
          [value]="profile().location"
          (input)="patch.emit({ location: read($event) })"
          autocomplete="address-level2"
        />
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>LinkedIn URL</mat-label>
        <input
          matInput
          type="url"
          [value]="profile().linkedinUrl"
          (input)="patch.emit({ linkedinUrl: read($event) })"
        />
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>GitHub URL</mat-label>
        <input
          matInput
          type="url"
          [value]="profile().githubUrl"
          (input)="patch.emit({ githubUrl: read($event) })"
        />
      </mat-form-field>

      <mat-form-field appearance="outline" class="wide">
        <mat-label>Headline</mat-label>
        <input
          matInput
          [value]="profile().headline"
          (input)="patch.emit({ headline: read($event) })"
        />
        <mat-hint>Shown under your name in the header.</mat-hint>
      </mat-form-field>
    </form>

    <div class="save-row">
      <button
        matButton="filled"
        type="button"
        [disabled]="!dirty() || saving()"
        (click)="save.emit()"
      >
        {{ saving() ? 'Saving…' : 'Save personal details' }}
      </button>
    </div>
  `,
  styleUrl: './form-section.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PersonalDetailsSectionComponent {
  readonly profile = input.required<Profile>();
  readonly dirty = input.required<boolean>();
  readonly saving = input.required<boolean>();

  readonly patch = output<Partial<Profile>>();
  readonly save = output<void>();

  protected readonly read = valueOf;
}
