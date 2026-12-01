import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

/**
 * Every service surfaces its errors through here. Nothing is swallowed.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly snackBar = inject(MatSnackBar);

  info(message: string): void {
    this.snackBar.open(message, 'Dismiss', { duration: 4000 });
  }

  /**
   * A toast whose action does something, for an operation worth taking back.
   * Longer-lived than a plain one: an undo the user never sees is no undo.
   */
  action(message: string, label: string, run: () => void): void {
    this.snackBar
      .open(message, label, { duration: 8000 })
      .onAction()
      .subscribe(() => run());
  }

  error(message: string): void {
    this.snackBar.open(message, 'Dismiss', {
      duration: 8000,
      panelClass: 'toast-error',
    });
  }

  /** Turns an unknown thrown value into a message worth showing. */
  fromError(context: string, error: unknown): string {
    const detail =
      error instanceof Error
        ? error.message
        : typeof error === 'string'
          ? error
          : 'Unexpected error';
    const message = `${context}: ${detail}`;
    this.error(message);
    return message;
  }
}
