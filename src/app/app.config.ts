import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, TitleStrategy, withComponentInputBinding } from '@angular/router';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { routes } from './app.routes';
import { AppTitleStrategy } from './core/title.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideNativeDateAdapter(),
    // Appends ' · SWITCH' to every route's own title.
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    // Day before month, to sit alongside the d MMM yyyy used everywhere else.
    { provide: MAT_DATE_LOCALE, useValue: 'en-GB' },
  ],
};
