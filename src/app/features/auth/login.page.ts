import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../core/auth/auth.service';
import { authErrorMessage, readAuthErrorDeep } from '../../core/auth/auth-error.util';
import { isSupabaseConfigured } from '../../core/supabase/supabase.client';

@Component({
  selector: 'app-login-page',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly configured = isSupabaseConfigured();

  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly showPassword = signal(false);

  protected readonly signingIn = signal(false);
  protected readonly sendingLink = signal(false);
  protected readonly linkSent = signal(false);
  protected readonly sentTo = signal('');
  protected readonly error = signal<string | null>(null);

  /** Why the last sign in link failed, taken straight out of the URL. */
  protected readonly redirectError = signal<string | null>(null);

  protected readonly busy = computed(() => this.signingIn() || this.sendingLink());
  protected readonly canSignIn = computed(
    () => this.email().trim().length > 0 && this.password().length > 0,
  );

  constructor() {
    const failure = readAuthErrorDeep(this.router.url);
    if (failure) {
      this.redirectError.set(authErrorMessage(failure));
      console.error('[auth] sign in link rejected', failure);
    }
  }

  protected onEmailInput(event: Event): void {
    this.email.set((event.target as HTMLInputElement).value);
    this.error.set(null);
  }

  protected onPasswordInput(event: Event): void {
    this.password.set((event.target as HTMLInputElement).value);
    this.error.set(null);
  }

  protected togglePassword(): void {
    this.showPassword.update((shown) => !shown);
  }

  /**
   * The native submit is stopped here. Without it the browser does a GET to
   * /login?email=... and reloads the page before anything is sent.
   */
  protected async signIn(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy() || !this.canSignIn()) {
      return;
    }
    this.signingIn.set(true);
    this.error.set(null);
    this.redirectError.set(null);
    try {
      await this.auth.signInWithPassword(this.email().trim(), this.password());
      await this.router.navigateByUrl(this.returnTo());
    } catch (cause) {
      this.error.set(cause instanceof Error ? cause.message : 'Could not sign in.');
    } finally {
      this.signingIn.set(false);
    }
  }

  protected async sendMagicLink(): Promise<void> {
    const address = this.email().trim();
    if (address.length === 0 || this.busy()) {
      return;
    }
    this.sendingLink.set(true);
    this.error.set(null);
    this.redirectError.set(null);
    try {
      await this.auth.sendMagicLink(address);
      this.sentTo.set(address);
      this.linkSent.set(true);
    } catch (cause) {
      this.error.set(cause instanceof Error ? cause.message : 'Could not send the link.');
    } finally {
      this.sendingLink.set(false);
    }
  }

  protected resetLink(): void {
    this.linkSent.set(false);
    this.error.set(null);
  }

  /** Where to land after signing in, defaulting to the jobs list. */
  private returnTo(): string {
    const target = this.route.snapshot.queryParamMap.get('returnTo');
    return target && target.startsWith('/') ? target : '/jobs';
  }
}
