import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { emptyEducation, type EducationEntry } from '../../core/models/profile.model';
import { moveBy, patchAt, removeAt, valueOf } from '../../shared/list-ops';
import { EntryControlsComponent } from './entry-controls.component';

@Component({
  selector: 'app-education-editor',
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, EntryControlsComponent],
  template: `
    @for (entry of entries(); track $index) {
      <div class="entry">
        <div class="entry-head">
          <span class="entry-title">{{ entry.institute || 'Qualification ' + ($index + 1) }}</span>
          <app-entry-controls
            [index]="$index"
            [count]="entries().length"
            noun="qualification"
            (move)="onMove($index, $event)"
            (remove)="onRemove($index)"
          />
        </div>

        <div class="fields">
          <mat-form-field appearance="outline">
            <mat-label>Degree</mat-label>
            <input
              matInput
              [value]="entry.degree"
              (input)="patch($index, { degree: read($event) })"
            />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Field</mat-label>
            <input
              matInput
              [value]="entry.field"
              (input)="patch($index, { field: read($event) })"
            />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Institute</mat-label>
            <input
              matInput
              [value]="entry.institute"
              (input)="patch($index, { institute: read($event) })"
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
          <mat-form-field appearance="outline">
            <mat-label>Grade</mat-label>
            <input
              matInput
              [value]="entry.grade"
              (input)="patch($index, { grade: read($event) })"
            />
          </mat-form-field>
        </div>
      </div>
    } @empty {
      <p class="muted empty">No education recorded.</p>
    }

    <button mat-stroked-button type="button" (click)="add()">Add qualification</button>
  `,
  styleUrl: './entry-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EducationEditorComponent {
  readonly entries = input.required<EducationEntry[]>();
  readonly entriesChange = output<EducationEntry[]>();

  protected read = valueOf;

  protected patch(index: number, change: Partial<EducationEntry>): void {
    this.entriesChange.emit(patchAt(this.entries(), index, change));
  }

  protected add(): void {
    this.entriesChange.emit([...this.entries(), emptyEducation()]);
  }

  protected onRemove(index: number): void {
    this.entriesChange.emit(removeAt(this.entries(), index));
  }

  protected onMove(index: number, delta: number): void {
    this.entriesChange.emit(moveBy(this.entries(), index, delta));
  }
}
