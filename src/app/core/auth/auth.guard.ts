import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Protects every route but /login. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const session = await auth.waitForSession();
  if (session) {
    return true;
  }
  return router.createUrlTree(['/login'], {
    queryParams: { returnTo: state.url },
  });
};

/** Keeps a signed in user off /login. */
export const guestGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const session = await auth.waitForSession();
  return session ? router.createUrlTree(['/jobs']) : true;
};
