import type { ResumeJson } from './resume.model.js';

/**
 * The nine rules from docs/RESUME_REFERENCE_EXAMPLES.md, as code that runs on
 * the model's JSON before anything is rendered.
 *
 * Rules 5 and 7, invented skills and banned claims, are the ones that matter.
 * They are the mechanical form of "never add anything extra just to match the
 * keywords", which is the whole point of generating from a fixed profile.
 */

export interface Violation {
  rule: number;
  /** Shown to the user, so it names the offending text. */
  message: string;
}

/** Everything the generated resume is allowed to draw on. */
export interface SourceFacts {
  /** Job titles exactly as the profile states them. */
  titles: string[];
  companies: string[];
  /** 'Jan 2025' style, plus 'Present' for a current role. */
  dates: string[];
  skills: string[];
  /** Career context, employment descriptions, everything free-text. */
  prose: string;
}

const EM_DASH = '—';

/** Rule 7. Held titles and credentials that must never be claimed. */
const BANNED = [
  'RFP',
  'RFI',
  'bid management',
  'tender',
  'BRD',
  'FRD',
  'CBAP',
  'ECBA',
  'PMI-PBA',
  'Scrum Master',
  'AWS Certified',
  'MBA',
];

/**
 * Rule 7, the two job titles. These may appear in a headline, which is a
 * positioning line, but never as a title the candidate has held. Only
 * experience[].title is checked, which is the designation field.
 */
const BANNED_HELD_TITLES = ['Business Analyst', 'Solution Engineer', 'Solutions Engineer'];

const MAX_BULLET_CHARS = 320;
const MIN_SUMMARY_SENTENCES = 3;
const MAX_SUMMARY_SENTENCES = 5;

/** Every string in the resume, with a label saying where it came from. */
function walk(value: unknown, path: string, out: { path: string; text: string }[]): void {
  if (typeof value === 'string') {
    out.push({ path, text: value });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, i) => walk(item, `${path}[${i}]`, out));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      walk(child, path ? `${path}.${key}` : key, out);
    }
  }
}

function normalise(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Digit runs, ignoring the ones that are part of a date we already check. */
function numbersIn(text: string): string[] {
  return [...text.matchAll(/\d[\d,.]*%?\+?/g)].map((match) => match[0]);
}

export function validateResume(resume: ResumeJson, facts: SourceFacts): Violation[] {
  const violations: Violation[] = [];
  const strings: { path: string; text: string }[] = [];
  walk(resume, '', strings);

  const corpus = normalise(
    [facts.prose, facts.skills.join(' '), facts.titles.join(' '), facts.companies.join(' ')].join(
      ' ',
    ),
  );

  // 1. No em dash anywhere.
  for (const { path, text } of strings) {
    if (text.includes(EM_DASH)) {
      violations.push({
        rule: 1,
        message: `Em dash in ${path}: "${text.trim().slice(0, 80)}"`,
      });
    }
  }

  // 2. Designation unchanged.
  for (const [i, role] of resume.experience.entries()) {
    if (!facts.titles.includes(role.title)) {
      violations.push({
        rule: 2,
        message: `Job title changed: "${role.title}" is not a title in the profile. Allowed: ${facts.titles.join(', ')}`,
      });
    }
    // 7, on the designation specifically.
    for (const banned of BANNED_HELD_TITLES) {
      if (normalise(role.title).includes(normalise(banned)) && !facts.titles.includes(role.title)) {
        violations.push({
          rule: 7,
          message: `experience[${i}] claims "${banned}" as a held job title.`,
        });
      }
    }
  }

  // 3. Companies unchanged.
  for (const role of resume.experience) {
    if (!facts.companies.includes(role.company)) {
      violations.push({
        rule: 3,
        message: `Employer changed: "${role.company}" is not an employer in the profile.`,
      });
    }
  }

  // 4. Dates unchanged.
  for (const role of resume.experience) {
    for (const date of [role.startDate, role.endDate]) {
      if (date && !facts.dates.includes(date)) {
        violations.push({
          rule: 4,
          message: `Date changed: "${date}" on ${role.company} is not a date in the profile.`,
        });
      }
    }
  }

  // 5. No invented skills. The one that matters most.
  for (const group of resume.skills) {
    for (const item of group.items) {
      const needle = normalise(item);
      const known =
        facts.skills.some((skill) => normalise(skill) === needle) || corpus.includes(needle);
      if (!known) {
        violations.push({
          rule: 5,
          message: `Invented skill: "${item}" appears nowhere in the profile, the career context or the role descriptions.`,
        });
      }
    }
  }

  // 6. No invented numbers.
  for (const { path, text } of strings) {
    if (path.startsWith('contact')) continue; // phone numbers, not claims
    for (const number of numbersIn(text)) {
      const bare = number.replace(/[,%+.]/g, '');
      if (bare.length === 0) continue;
      if (facts.dates.some((date) => date.includes(bare))) continue; // a year
      if (corpus.replace(/[,%+.]/g, '').includes(bare)) continue;
      violations.push({
        rule: 6,
        message: `Unsupported figure "${number}" in ${path}. No such number appears in the profile or career context.`,
      });
    }
  }

  // 7. Banned claims, anywhere in the document.
  for (const { path, text } of strings) {
    for (const banned of BANNED) {
      const pattern = new RegExp(`\\b${banned.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')}\\b`, 'i');
      if (pattern.test(text)) {
        violations.push({ rule: 7, message: `Banned claim "${banned}" in ${path}.` });
      }
    }
  }

  // 8. Bullet length.
  for (const role of resume.experience) {
    for (const bullet of role.bullets) {
      if (bullet.length > MAX_BULLET_CHARS) {
        violations.push({
          rule: 8,
          message: `Bullet on ${role.company} runs to ${bullet.length} characters, over the ${MAX_BULLET_CHARS} limit: "${bullet.slice(0, 60)}..."`,
        });
      }
    }
  }

  // 9. Summary length.
  const sentences = resume.summary
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean).length;
  if (sentences < MIN_SUMMARY_SENTENCES || sentences > MAX_SUMMARY_SENTENCES) {
    violations.push({
      rule: 9,
      message: `Summary is ${sentences} sentences; it should be ${MIN_SUMMARY_SENTENCES} to ${MAX_SUMMARY_SENTENCES}.`,
    });
  }

  return violations;
}

/** Appended to the prompt on the retry, so the model sees what it broke. */
export function violationsAsFeedback(violations: Violation[]): string {
  const lines = violations.map((v) => `- Rule ${v.rule}: ${v.message}`);
  return [
    'Your previous attempt broke these rules. Fix every one of them.',
    'Do not solve a violation by inventing new material; remove the offending claim instead.',
    ...lines,
  ].join('\n');
}
