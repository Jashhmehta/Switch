import { computed, inject, Injectable, signal } from '@angular/core';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../supabase/supabase.client';
import { ToastService } from '../services/toast.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly toast = inject(ToastService);

  private readonly sessionState = signal<Session | null>(null);
  /** False until the stored session has been read back from storage. */
  private readonly readyState = signal(false);

  readonly session = this.sessionState.asReadonly();
  readonly ready = this.readyState.asReadonly();
  readonly user = computed<User | null>(() => this.sessionState()?.user ?? null);
  readonly isSignedIn = computed(() => this.sessionState() !== null);
  readonly email = computed(() => this.sessionState()?.user.email ?? null);

  private restore: Promise<void> | null = null;

  constructor() {
    supabase.auth.onAuthStateChange((_event, session) => {
      this.sessionState.set(session);
      this.readyState.set(true);
    });
  }

  /**
   * Resolves once the session stored in the browser has been read. The guard
   * awaits this so a reload on a protected route does not bounce to /login.
   */
  async waitForSession(): Promise<Session | null> {
    if (!isSupabaseConfigured()) {
      this.readyState.set(true);
      return null;
    }
    this.restore ??= (async () => {
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        this.toast.fromError('Could not read the stored session', error);
      }
      this.sessionState.set(data.session ?? null);
      this.readyState.set(true);
    })();
    await this.restore;
    return this.sessionState();
  }

  /**
   * Email and password, the primary way in. Throws so the caller can show its
   * own error state.
   */
  async signInWithPassword(email: string, password: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is not configured. Fill in the environment file.');
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      console.error('[auth] signInWithPassword failed', error);
      throw new Error(error.message);
    }
  }

  /** Sends a magic link. Throws so the caller can show its own error state. */
  async sendMagicLink(email: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      throw new Error('Supabase is not configured. Fill in the environment file.');
    }
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: window.location.origin,
        // Single user, created in the Supabase dashboard. No sign up flow.
        shouldCreateUser: false,
      },
    });
    if (error) {
      // Logged as well as shown, so the full Supabase error is inspectable.
      console.error('[auth] signInWithOtp failed', error);
      throw new Error(error.message);
    }
  }

  async signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) {
      this.toast.fromError('Sign out failed', error);
      return;
    }
    this.sessionState.set(null);
  }
}
