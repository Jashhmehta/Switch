import { effect, Injectable, signal } from '@angular/core';

export type ThemeChoice = 'system' | 'light' | 'dark';

/**
 * Must match the key and the values the inline script in index.html uses.
 * That script applies the attribute before this bundle loads, which is what
 * stops a dark-theme user seeing a white flash on every reload.
 */
export const THEME_STORAGE_KEY = 'switch.theme';

function isChoice(value: string | null): value is ThemeChoice {
  return value === 'system' || value === 'light' || value === 'dark';
}

/** Storage throws in a private window, and is empty on a first visit. */
function readStored(): ThemeChoice {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isChoice(stored) ? stored : 'system';
  } catch {
    return 'system';
  }
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly choice = signal<ThemeChoice>(readStored());

  constructor() {
    effect(() => this.apply(this.choice()));
  }

  set(choice: ThemeChoice): void {
    this.choice.set(choice);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, choice);
    } catch {
      // The choice still applies for this session; it just will not persist.
    }
  }

  /**
   * System removes the attribute entirely rather than writing a third value,
   * so the prefers-color-scheme block in the tokens takes over.
   */
  private apply(choice: ThemeChoice): void {
    const root = document.documentElement;
    if (choice === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', choice);
    }
  }
}
