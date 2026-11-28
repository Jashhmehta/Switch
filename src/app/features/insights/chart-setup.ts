import { Chart, registerables } from 'chart.js';

/**
 * Registers Chart.js controllers, scales and elements.
 *
 * This lives in the insights feature rather than in app.config so that
 * Chart.js is bundled with the lazily loaded insights route instead of being
 * pulled into the initial download, which every other page would pay for.
 */
Chart.register(...registerables);
