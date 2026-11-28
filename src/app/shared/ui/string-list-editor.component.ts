import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

/**
 * Add, edit, remove and reorder a plain list of strings. Used on its own for
 * honest gaps and certifications, and nested inside the richer editors for
 * bullets, tags and skills.
 */
@Component({
  selector: 'app-string-list-editor',
  imports: [MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule],
  template: `
    <div class="list">
      @for (item of items(); track $index) {
        <div class="row">
          <mat-form-field appearance="outline" class="field">
            <mat-label>{{ itemLabel() }} {{ $index + 1 }}</mat-label>
            <input matInput type="text" [value]="item" (input)="edit($index, $event)" />
          </mat-form-field>
          <div class="controls">
            <button
              mat-icon-button
              type="button"
              [disabled]="$index === 0"
              [attr.aria-label]="'Move ' + itemLabel() + ' ' + ($index + 1) + ' up'"
              (click)="move($index, -1)"
            >
              <mat-icon>arrow_upward</mat-icon>
            </button>
            <button
              mat-icon-button
              type="button"
              [disabled]="$index === items().length - 1"
              [attr.aria-label]="'Move ' + itemLabel() + ' ' + ($index + 1) + ' down'"
              (click)="move($index, 1)"
            >
              <mat-icon>arrow_downward</mat-icon>
            </button>
            <button
              mat-icon-button
              type="button"
              [attr.aria-label]="'Remove ' + itemLabel() + ' ' + ($index + 1)"
              (click)="remove($index)"
            >
              <mat-icon>close</mat-icon>
            </button>
          </div>
        </div>
      } @empty {
        <p class="muted empty">{{ emptyMessage() }}</p>
      }

      <button mat-stroked-button type="button" class="add" (click)="add()">
        Add {{ itemLabel() }}
      </button>
    </div>
  `,
  styles: `
    .list {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
      align-items: flex-start;
    }
    .row {
      display: flex;
      align-items: flex-start;
      gap: var(--space-1);
      width: 100%;
    }
    .field {
      flex: 1;
      --mat-form-field-container-height: 44px;
    }
    ::ng-deep .field .mat-mdc-form-field-subscript-wrapper {
      display: none;
    }
    .controls {
      display: flex;
      align-items: center;
      padding-top: 2px;
    }
    .empty {
      margin: 0 0 var(--space-2);
      font-size: 13px;
    }
    .add {
      margin-top: var(--space-2);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StringListEditorComponent {
  readonly items = input.required<string[]>();
  readonly itemLabel = input<string>('item');
  readonly emptyMessage = input<string>('Nothing here yet.');
  readonly itemsChange = output<string[]>();

  protected edit(index: number, event: Event): void {
    const next = [...this.items()];
    next[index] = (event.target as HTMLInputElement).value;
    this.itemsChange.emit(next);
  }

  protected add(): void {
    this.itemsChange.emit([...this.items(), '']);
  }

  protected remove(index: number): void {
    this.itemsChange.emit(this.items().filter((_, i) => i !== index));
  }

  protected move(index: number, delta: number): void {
    const next = [...this.items()];
    const target = index + delta;
    if (target < 0 || target >= next.length) {
      return;
    }
    [next[index], next[target]] = [next[target], next[index]];
    this.itemsChange.emit(next);
  }
}
