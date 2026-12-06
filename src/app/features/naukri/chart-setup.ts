import { Chart, registerables } from 'chart.js';

/**
 * Registers Chart.js controllers, scales and elements for this feature.
 *
 * It lives here rather than in app.config so Chart.js is bundled with the
 * lazily loaded Naukri route instead of being pulled into the initial
 * download, which every other page would pay for. Registering twice is
 * harmless, so the insights feature keeping its own copy costs nothing.
 */
Chart.register(...registerables);
