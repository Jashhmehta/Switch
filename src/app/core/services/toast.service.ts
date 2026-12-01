import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

/** PostgrestError and friends: a message, often with a hint worth keeping. */
function readMessage(error: unknown): string | null {
  if (typeof error !== 'object' || error === null) return null;
  const record = error as Record<string, unknown>;
  const message = typeof record['message'] === 'string' ? record['message'] : null;
  const hint = typeof record['hint'] === 'string' ? record['hint'] : null;
  if (!message) return null;
  return hint ? `${message} (${hint})` : message;
}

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

  /**
   * Turns an unknown thrown value into a message worth showing.
   *
   * Supabase errors are plain objects, not Error instances, so reading only
   * `instanceof Error` threw away every detail PostgREST sent and left
   * "Unexpected error" in its place. The database's own message is usually
   * the one sentence that explains the failure, so it is kept.
   */
  fromError(context: string, error: unknown): string {
    const detail =
      error instanceof Error
        ? error.message
        : typeof error === 'string'
          ? error
          : (readMessage(error) ?? 'Unexpected error');
    const message = `${context}: ${detail}`;
    this.error(message);
    return message;
  }
}
