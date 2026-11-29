// Regenerates api/reference-examples.ts from the markdown, so the prompt and
// the document cannot drift. Run after editing
// docs/RESUME_REFERENCE_EXAMPLES.md, then commit both.
const fs = require('fs');

const doc = fs.readFileSync('docs/RESUME_REFERENCE_EXAMPLES.md', 'utf8');
const start = doc.indexOf('## What makes these good');
const end = doc.indexOf('## Rules the generated JSON must satisfy');
if (start === -1 || end === -1) {
  throw new Error('Could not find the guidance and rules headings in the reference doc');
}
const block = doc.slice(start, end).trim();

const header = `/**
 * Few-shot material for the generation prompt, lifted verbatim from
 * docs/RESUME_REFERENCE_EXAMPLES.md.
 *
 * These are three real resumes, hand-written for real applications and
 * corrected against Jash's own feedback. They are the quality bar. A model
 * shown the same person re-angled for three different roles produces far
 * better output than one given rules alone, which is why they are here rather
 * than summarised.
 *
 * The rules table is deliberately not included: it is enforced in code, in
 * resume-validation.ts, rather than asked for politely in a prompt.
 *
 * Regenerate with scripts/sync-reference-examples.js if the doc changes.
 */
export const REFERENCE_EXAMPLES = `;

fs.writeFileSync('api/reference-examples.ts', `${header}${JSON.stringify(block)};\n`);
console.log(`sync-reference-examples: embedded ${block.length} characters`);
