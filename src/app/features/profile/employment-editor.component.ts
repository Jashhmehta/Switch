import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { emptyEmployment, type EmploymentEntry } from '../../core/models/profile.model';
import { moveBy, patchAt, removeAt, valueOf } from '../../shared/list-ops';
import { StringListEditorComponent } from '../../shared/ui/string-list-editor.component';
import { EntryControlsComponent } from './entry-controls.component';

@Component({
  selector: 'app-employment-editor',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    StringListEditorComponent,
    EntryControlsComponent,
  ],
  template: `
    @for (entry of entries(); track $index) {
      <div class="entry">
        <div class="entry-head">
          <span class="entry-title">{{ entry.company || 'Role ' + ($index + 1) }}</span>
          <app-entry-controls
            [index]="$index"
            [count]="entries().length"
            noun="role"
            (move)="onMove($index, $event)"
            (remove)="onRemove($index)"
          />
        </div>

        <div class="fields">
          <mat-form-field appearance="outline">
            <mat-label>Company</mat-label>
            <input
              matInput
              [value]="entry.company"
              (input)="patch($index, { company: read($event) })"
            />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Title</mat-label>
            <input
              matInput
              [value]="entry.title"
              (input)="patch($index, { title: read($event) })"
            />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Client</mat-label>
            <input
              matInput
              [value]="entry.client"
              (input)="patch($index, { client: read($event) })"
            />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Location</mat-label>
            <input
              matInput
              [value]="entry.location"
              (input)="patch($index, { location: read($event) })"
            />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Start</mat-label>
            <input
              matInput
              [value]="entry.start"
              (input)="patch($index, { start: read($event) })"
            />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>End</mat-label>
            <input matInput [value]="entry.end" (input)="patch($index, { end: read($event) })" />
          </mat-form-field>
        </div>

        <span class="sub-label">Bullets</span>
        <app-string-list-editor
          [items]="entry.bullets"
          itemLabel="bullet"
          emptyMessage="No bullets for this role yet."
          (itemsChange)="patch($index, { bullets: $event })"
        />
      </div>
    } @empty {
      <p class="muted empty">No employment history recorded.</p>
    }

    <button mat-stroked-button type="button" (click)="add()">Add role</button>
  `,
  styleUrl: './entry-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmploymentEditorComponent {
  readonly entries = input.required<EmploymentEntry[]>();
  readonly entriesChange = output<EmploymentEntry[]>();

  protected read = valueOf;

  protected patch(index: number, change: Partial<EmploymentEntry>): void {
    this.entriesChange.emit(patchAt(this.entries(), index, change));
  }

  protected add(): void {
    this.entriesChange.emit([...this.entries(), emptyEmployment()]);
  }

  protected onRemove(index: number): void {
    this.entriesChange.emit(removeAt(this.entries(), index));
  }

  protected onMove(index: number, delta: number): void {
    this.entriesChange.emit(moveBy(this.entries(), index, delta));
  }
}
