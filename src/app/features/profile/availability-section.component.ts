import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import type { Profile } from '../../core/models/profile.model';
import { valueOf } from '../../shared/list-ops';

@Component({
  selector: 'app-availability-section',
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatChipsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  template: `
    <form class="grid" (submit)="$event.preventDefault()">
      <mat-form-field appearance="outline">
        <mat-label>Current CTC</mat-label>
        <input
          matInput
          [value]="profile().currentCtc"
          (input)="patch.emit({ currentCtc: read($event) })"
        />
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Target CTC</mat-label>
        <input
          matInput
          [value]="profile().targetCtc"
          (input)="patch.emit({ targetCtc: read($event) })"
        />
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Notice period</mat-label>
        <input
          matInput
          [value]="profile().noticePeriod"
          (input)="patch.emit({ noticePeriod: read($event) })"
        />
        <mat-hint>As you would say it, for example "1 month".</mat-hint>
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Notice period in days</mat-label>
        <input
          matInput
          type="number"
          min="0"
          [value]="profile().noticePeriodDays"
          (input)="patch.emit({ noticePeriodDays: readNumber($event) })"
        />
        <mat-hint>Used for sorting and filtering.</mat-hint>
      </mat-form-field>

      <div class="checkbox-row">
        <mat-checkbox
          [checked]="profile().openToRelocate"
          (change)="patch.emit({ openToRelocate: $event.checked })"
        >
          Open to relocating
        </mat-checkbox>
      </div>

      <div class="wide">
        <mat-form-field appearance="outline" class="full">
          <mat-label>Preferred locations</mat-label>
          <mat-chip-grid #locationGrid>
            @for (location of profile().preferredLocations; track location) {
              <mat-chip-row (removed)="removeLocation(location)">
                {{ location }}
                <button matChipRemove [attr.aria-label]="'Remove ' + location">
                  <mat-icon>cancel</mat-icon>
                </button>
              </mat-chip-row>
            }
            <input
              placeholder="Add a city, then press Enter"
              [matChipInputFor]="locationGrid"
              (matChipInputTokenEnd)="addLocation($event.value, $event.chipInput)"
            />
          </mat-chip-grid>
        </mat-form-field>
      </div>
    </form>

    <div class="save-row">
      <button
        matButton="filled"
        type="button"
        [disabled]="!dirty() || saving()"
        (click)="save.emit()"
      >
        {{ saving() ? 'Saving…' : 'Save compensation and availability' }}
      </button>
    </div>
  `,
  styleUrl: './form-section.scss',
  styles: `
    .full {
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvailabilitySectionComponent {
  readonly profile = input.required<Profile>();
  readonly dirty = input.required<boolean>();
  readonly saving = input.required<boolean>();

  readonly patch = output<Partial<Profile>>();
  readonly save = output<void>();

  protected readonly read = valueOf;
  protected readonly pending = signal('');

  protected readNumber(event: Event): number | null {
    const raw = valueOf(event).trim();
    if (raw.length === 0) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  }

  protected addLocation(value: string, chipInput: { clear: () => void }): void {
    const trimmed = value.trim();
    chipInput.clear();
    if (trimmed.length === 0) return;
    const current = this.profile().preferredLocations;
    if (current.some((existing) => existing.toLowerCase() === trimmed.toLowerCase())) return;
    this.patch.emit({ preferredLocations: [...current, trimmed] });
  }

  protected removeLocation(location: string): void {
    this.patch.emit({
      preferredLocations: this.profile().preferredLocations.filter((item) => item !== location),
    });
  }
}
