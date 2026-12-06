import { Injectable, signal, type Signal } from '@angular/core';

/**
 * The chart colours, read from the CSS tokens rather than written as hex.
 *
 * A canvas cannot inherit CSS, so a chart with literal colours in it is a
 * chart that is correct in one theme and wrong in the other. These are read
 * from the live computed style and re-read whenever the theme changes.
 */
export interface ChartPalette {
  text: string;
  muted: string;
  grid: string;
  surface: string;
  series: string;
  onTarget: string;
  offTarget: string;
  accent: string;
}

function token(style: CSSStyleDeclaration, name: string, fallback: string): string {
  const value = style.getPropertyValue(name).trim();
  return value.length > 0 ? value : fallback;
}

function readPalette(): ChartPalette {
  const style = getComputedStyle(document.documentElement);
  return {
    text: token(style, '--text', '#14181d'),
    muted: token(style, '--text-muted', '#5b6673'),
    grid: token(style, '--chart-grid', '#e7ebef'),
    surface: token(style, '--surface', '#ffffff'),
    series: token(style, '--chart-series', '#1a3c5e'),
    // On target is the good colour and off target the warning one: drift is
    // not an error, it is something to watch.
    onTarget: token(style, '--good', '#2c7049'),
    offTarget: token(style, '--warn', '#8a6118'),
    accent: token(style, '--accent', '#1a3c5e'),
  };
}

/**
 * Deliberately not derived from ThemeService.choice(): that signal changes
 * before the effect that writes data-theme on the document has run, so a
 * computed reading off it would read the OLD colours. A MutationObserver
 * fires after the attribute is actually on the element, which is the only
 * moment the new values exist to be read.
 */
@Injectable({ providedIn: 'root' })
export class ChartThemeService {
  private readonly current = signal<ChartPalette>(readPalette());

  readonly palette: Signal<ChartPalette> = this.current.asReadonly();

  constructor() {
    const refresh = (): void => this.current.set(readPalette());

    new MutationObserver(refresh).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    // System is the default choice, and then the OS is what changes.
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', refresh);
  }
}
