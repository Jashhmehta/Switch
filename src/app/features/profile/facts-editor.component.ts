import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { emptyFact, type ProfileFact } from '../../core/models/profile.model';
import { StringListEditorComponent } from '../../shared/ui/string-list-editor.component';

@Component({
  selector: 'app-facts-editor',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    StringListEditorComponent,
  ],
  template: `
    @for (fact of facts(); track fact.id) {
      <div class="entry">
        <div class="entry-head">
          <span class="entry-title">Fact {{ $index + 1 }}</span>
          <span class="entry-controls">
            <button
              mat-icon-button
              type="button"
              [disabled]="$index === 0"
              [attr.aria-label]="'Move fact ' + ($index + 1) + ' up'"
              (click)="move($index, -1)"
            >
              <mat-icon>arrow_upward</mat-icon>
            </button>
            <button
              mat-icon-button
              type="button"
              [disabled]="$index === facts().length - 1"
              [attr.aria-label]="'Move fact ' + ($index + 1) + ' down'"
              (click)="move($index, 1)"
            >
              <mat-icon>arrow_downward</mat-icon>
            </button>
            <button
              mat-icon-button
              type="button"
              [attr.aria-label]="'Remove fact ' + ($index + 1)"
              (click)="remove($index)"
            >
              <mat-icon>close</mat-icon>
            </button>
          </span>
        </div>

        <div class="fields">
          <mat-form-field appearance="outline">
            <mat-label>Category</mat-label>
            <input
              matInput
              type="text"
              [value]="fact.category"
              (input)="patch($index, { category: valueOf($event) })"
            />
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline" class="wide">
          <mat-label>Fact</mat-label>
          <textarea
            matInput
            rows="2"
            [value]="fact.text"
            (input)="patch($index, { text: valueOf($event) })"
          ></textarea>
        </mat-form-field>

        <span class="sub-label">Tags</span>
        <app-string-list-editor
          [items]="fact.tags"
          itemLabel="tag"
          emptyMessage="No tags on this fact."
          (itemsChange)="patch($index, { tags: $event })"
        />
      </div>
    } @empty {
      <p class="muted empty">
        No facts recorded. These are the specifics resume generation is allowed to draw on.
      </p>
    }

    <button mat-stroked-button type="button" (click)="add()">Add fact</button>
  `,
  styleUrl: './entry-list.scss',
  styles: `
    .wide {
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FactsEditorComponent {
  readonly facts = input.required<ProfileFact[]>();
  readonly factsChange = output<ProfileFact[]>();

  protected valueOf(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected patch(index: number, change: Partial<ProfileFact>): void {
    const next = [...this.facts()];
    next[index] = { ...next[index], ...change };
    this.factsChange.emit(next);
  }

  protected add(): void {
    this.factsChange.emit([...this.facts(), emptyFact()]);
  }

  protected remove(index: number): void {
    this.factsChange.emit(this.facts().filter((_, i) => i !== index));
  }

  protected move(index: number, delta: number): void {
    const next = [...this.facts()];
    const target = index + delta;
    if (target < 0 || target >= next.length) {
      return;
    }
    [next[index], next[target]] = [next[target], next[index]];
    this.factsChange.emit(next);
  }
}
