import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/** Move up, move down and remove, shared by the repeatable editors. */
@Component({
  selector: 'app-entry-controls',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <span class="entry-controls">
      <button
        mat-icon-button
        type="button"
        [disabled]="index() === 0"
        [attr.aria-label]="'Move ' + noun() + ' ' + (index() + 1) + ' up'"
        (click)="move.emit(-1)"
      >
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button
        mat-icon-button
        type="button"
        [disabled]="index() === count() - 1"
        [attr.aria-label]="'Move ' + noun() + ' ' + (index() + 1) + ' down'"
        (click)="move.emit(1)"
      >
        <mat-icon>arrow_downward</mat-icon>
      </button>
      <button
        mat-icon-button
        type="button"
        [attr.aria-label]="'Remove ' + noun() + ' ' + (index() + 1)"
        (click)="remove.emit()"
      >
        <mat-icon>close</mat-icon>
      </button>
    </span>
  `,
  styles: `
    .entry-controls {
      display: flex;
      align-items: center;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntryControlsComponent {
  readonly index = input.required<number>();
  readonly count = input.required<number>();
  readonly noun = input.required<string>();
  readonly move = output<number>();
  readonly remove = output<void>();
}
