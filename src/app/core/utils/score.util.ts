import type { ScoreBreakdown } from '../models/job.model';

export type ScoreBand = 'strong' | 'fair' | 'weak' | 'unscored';

/** Bands from section 6.4: 75 and up, 60 to 74, below 60. */
export function scoreBand(score: number | null): ScoreBand {
  if (score === null) {
    return 'unscored';
  }
  if (score >= 75) {
    return 'strong';
  }
  return score >= 60 ? 'fair' : 'weak';
}

export interface ScoreComponent {
  label: string;
  value: number;
  max: number;
}

/** The four components in a fixed order, with their maximums. */
export function scoreComponents(breakdown: ScoreBreakdown | null): ScoreComponent[] {
  if (!breakdown) {
    return [];
  }
  return [
    { label: 'Requirements', value: breakdown.requirements, max: 35 },
    { label: 'Experience', value: breakdown.experience, max: 25 },
    { label: 'Competition', value: breakdown.competition, max: 20 },
    { label: 'Blockers', value: breakdown.blockers, max: 20 },
  ];
}

/** One line per component, used as the score badge tooltip. */
export function breakdownSummary(breakdown: ScoreBreakdown | null): string {
  const parts = scoreComponents(breakdown).map((c) => `${c.label} ${c.value}/${c.max}`);
  if (parts.length === 0) {
    return 'No breakdown recorded';
  }
  const penalties = breakdown?.penalties ?? [];
  for (const penalty of penalties) {
    parts.push(`${penalty.reason} ${penalty.points}`);
  }
  return parts.join(', ');
}
