import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { emptySkillGroup, type SkillGroup } from '../../core/models/profile.model';
import { moveBy, patchAt, removeAt, valueOf } from '../../shared/list-ops';
import { StringListEditorComponent } from '../../shared/ui/string-list-editor.component';
import { EntryControlsComponent } from './entry-controls.component';

@Component({
  selector: 'app-skills-editor',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    StringListEditorComponent,
    EntryControlsComponent,
  ],
  template: `
    @for (group of groups(); track $index) {
      <div class="entry">
        <div class="entry-head">
          <span class="entry-title">{{ group.name || 'Group ' + ($index + 1) }}</span>
          <app-entry-controls
            [index]="$index"
            [count]="groups().length"
            noun="group"
            (move)="onMove($index, $event)"
            (remove)="onRemove($index)"
          />
        </div>

        <mat-form-field appearance="outline" class="wide">
          <mat-label>Group heading</mat-label>
          <input matInput [value]="group.name" (input)="patch($index, { name: read($event) })" />
          <mat-hint>A group with no heading is not saved.</mat-hint>
        </mat-form-field>

        <span class="sub-label">Skills</span>
        <app-string-list-editor
          [items]="group.skills"
          itemLabel="skill"
          emptyMessage="No skills in this group yet."
          (itemsChange)="patch($index, { skills: $event })"
        />
      </div>
    } @empty {
      <p class="muted empty">No skill groups recorded.</p>
    }

    <button mat-stroked-button type="button" (click)="add()">Add skill group</button>
  `,
  styleUrl: './entry-list.scss',
  styles: `
    .wide {
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SkillsEditorComponent {
  readonly groups = input.required<SkillGroup[]>();
  readonly groupsChange = output<SkillGroup[]>();

  protected read = valueOf;

  protected patch(index: number, change: Partial<SkillGroup>): void {
    this.groupsChange.emit(patchAt(this.groups(), index, change));
  }

  protected add(): void {
    this.groupsChange.emit([...this.groups(), emptySkillGroup()]);
  }

  protected onRemove(index: number): void {
    this.groupsChange.emit(removeAt(this.groups(), index));
  }

  protected onMove(index: number, delta: number): void {
    this.groupsChange.emit(moveBy(this.groups(), index, delta));
  }
}
