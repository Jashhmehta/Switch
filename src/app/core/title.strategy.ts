import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { TitleStrategy, type RouterStateSnapshot } from '@angular/router';

/** The base title, and the last thing in every tab label. */
export const APP_NAME = 'SWITCH';

/**
 * `Jobs · SWITCH`, or just `SWITCH` when a route names no page. The app name
 * goes last, so the part that differs between tabs is the part still visible
 * when the browser truncates the label.
 */
export function pageTitle(page: string | null | undefined): string {
  const trimmed = page?.trim();
  return trimmed ? `${trimmed} · ${APP_NAME}` : APP_NAME;
}

/**
 * Routes carry only their own name, for example `title: 'Jobs'`, and this
 * adds the app name. A route with no title gets the bare app name rather
 * than Angular's default of leaving whatever was there before.
 */
@Injectable({ providedIn: 'root' })
export class AppTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.title.setTitle(pageTitle(this.buildTitle(snapshot)));
  }
}
