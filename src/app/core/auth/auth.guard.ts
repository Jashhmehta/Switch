import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { readAuthError, stripAuthParams } from './auth-error.util';

/**
 * Protects every route but /login.
 *
 * waitForSession resolves supabase.auth.getSession, which awaits the client's
 * initialization promise. That promise is what performs the detectSessionInUrl
 * exchange, so by the time this guard decides, a callback URL carrying a code
 * has already been turned into a session. A failed or expired link resolves
 * with no session and leaves its error details in the URL, which are forwarded
 * to the login page as real parameters rather than buried inside returnTo.
 */
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const session = await auth.waitForSession();
  if (session) {
    return true;
  }

  const authError = readAuthError(state.url);
  if (authError) {
    return router.createUrlTree(['/login'], {
      queryParams: {
        error: authError.error,
        error_code: authError.code,
        error_description: authError.description,
      },
    });
  }

  const returnTo = stripAuthParams(state.url);
  return router.createUrlTree(['/login'], {
    queryParams: returnTo === '/' ? {} : { returnTo },
  });
};

/** Keeps a signed in user off /login. */
export const guestGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const session = await auth.waitForSession();
  return session ? router.createUrlTree(['/jobs']) : true;
};
