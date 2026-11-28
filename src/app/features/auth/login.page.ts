import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../core/auth/auth.service';
import { isSupabaseConfigured } from '../../core/supabase/supabase.client';

@Component({
  selector: 'app-login-page',
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, MatProgressSpinnerModule],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  private readonly auth = inject(AuthService);

  protected readonly configured = isSupabaseConfigured();

  protected readonly email = signal('');
  protected readonly sending = signal(false);
  protected readonly sent = signal(false);
  protected readonly sentTo = signal('');
  protected readonly error = signal<string | null>(null);

  protected onEmailInput(event: Event): void {
    this.email.set((event.target as HTMLInputElement).value);
    this.error.set(null);
  }

  /**
   * The native submit is stopped here. Without it the browser does a GET to
   * /login?email=... and reloads the page before anything is sent.
   */
  protected async send(event?: Event): Promise<void> {
    event?.preventDefault();
    const address = this.email().trim();
    if (address.length === 0 || this.sending()) {
      return;
    }
    this.sending.set(true);
    this.error.set(null);
    try {
      await this.auth.sendMagicLink(address);
      this.sentTo.set(address);
      this.sent.set(true);
    } catch (cause) {
      this.error.set(cause instanceof Error ? cause.message : 'Could not send the link.');
    } finally {
      this.sending.set(false);
    }
  }

  protected reset(): void {
    this.sent.set(false);
    this.email.set('');
    this.error.set(null);
  }
}
