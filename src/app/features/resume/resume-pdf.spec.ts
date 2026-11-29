import { describe, expect, it, beforeAll } from 'vitest';
import { buildResumeDocDefinition, resumeFileName } from './resume-pdf';
import { renderPdfBuffer } from './resume-pdf.node';
import { RESUME_FIXTURE } from './resume.fixture';

/**
 * Renders the fixture to a real PDF and reads the text back out of it. This is
 * how the renderer is verified without an Anthropic API key: nothing here
 * calls a model.
 */
async function extractText(pdf: Buffer): Promise<{ text: string; pageCount: number }> {
  // The legacy build is the one that runs outside a browser.
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(pdf),
    useSystemFonts: false,
    isEvalSupported: false,
  }).promise;

  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    // Joined with nothing, not a space: pdfjs emits one item per word plus
    // explicit space items, and it breaks words at hyphens and slashes, so a
    // space separator would turn Saint-Gobain into "Saint- Gobain".
    pages.push(
      content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join('')
        .replace(/\s+/g, ' ')
        .trim(),
    );
  }
  return { text: pages.join('\n'), pageCount: doc.numPages };
}

describe('resume PDF renderer', () => {
  let text: string;
  let pageCount: number;

  beforeAll(async () => {
    const pdf = await renderPdfBuffer(buildResumeDocDefinition(RESUME_FIXTURE));
    ({ text, pageCount } = await extractText(pdf));
  }, 30000);

  it('renders the four section headings', () => {
    for (const headingText of ['Experience', 'Education', 'Skills', 'Certifications']) {
      expect(text).toContain(headingText);
    }
  });

  it('puts the title, then the company, then the dates, in that order', () => {
    const role = RESUME_FIXTURE.experience[0];
    const titleAt = text.indexOf(role.title);
    const companyAt = text.indexOf(role.company, titleAt);
    const datesAt = text.indexOf(role.startDate, companyAt);

    expect(titleAt).toBeGreaterThan(-1);
    expect(companyAt).toBeGreaterThan(titleAt);
    expect(datesAt).toBeGreaterThan(companyAt);
    expect(text).toContain(`${role.startDate} – ${role.endDate}`);
  });

  it('contains no em dash anywhere in the output', () => {
    expect(text).not.toContain('—');
  });

  it('puts the contact details in the body, above the first section', () => {
    const emailAt = text.indexOf(RESUME_FIXTURE.contact.email);
    const firstHeadingAt = text.indexOf('Experience');
    expect(emailAt).toBeGreaterThan(-1);
    expect(emailAt).toBeLessThan(firstHeadingAt);
  });

  it('fits on one page', () => {
    expect(pageCount).toBe(1);
  });
});

describe('buildResumeDocDefinition', () => {
  it('uses no tables, which are the main cause of autofill failure', () => {
    const json = JSON.stringify(buildResumeDocDefinition(RESUME_FIXTURE));
    expect(json).not.toContain('"table"');
    expect(json).not.toContain('"columns"');
  });

  it('writes no em dash into the document definition', () => {
    expect(JSON.stringify(buildResumeDocDefinition(RESUME_FIXTURE))).not.toContain('—');
  });
});

describe('resumeFileName', () => {
  it('builds the download name from the company and role', () => {
    expect(resumeFileName('Saint-Gobain INDEC', 'Business Analyst')).toBe(
      'Jash_Mehta_Resume_Saint_Gobain_INDEC_Business_Analyst.pdf',
    );
  });
});
