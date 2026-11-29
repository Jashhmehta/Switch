import type { TDocumentDefinitions, Content } from 'pdfmake/interfaces';
import type { ResumeJson } from './resume.model';

/**
 * Turns a ResumeJson into a PDF. This file, not the model, owns the layout.
 *
 * Everything here is shaped by what resume parsers and autofill can read:
 *
 * - No tables anywhere. A role is three stacked lines. Tables are the single
 *   biggest cause of autofill putting the company in the title field.
 * - One column, so the reading order in the PDF is the reading order on the
 *   page.
 * - Real text only. Nothing is drawn as an image.
 * - Contact details are the first lines of the body, not a header or footer,
 *   which many parsers discard before they start.
 */

const SECTION_HEADINGS = ['Experience', 'Education', 'Skills', 'Certifications'] as const;

/** An em dash would break a NEVER rule, so the range uses an en dash. */
const RANGE_SEPARATOR = ' – ';

function heading(text: (typeof SECTION_HEADINGS)[number]): Content {
  return { text, style: 'sectionHeading' };
}

function contactLine(resume: ResumeJson): string {
  const { email, phone, location } = resume.contact;
  return [email, phone, location].filter(Boolean).join(' | ');
}

function linkLine(resume: ResumeJson): string {
  const { linkedin, github } = resume.contact;
  return [linkedin, github].filter(Boolean).join(' | ');
}

function experienceBlocks(resume: ResumeJson): Content[] {
  const blocks: Content[] = [];

  for (const role of resume.experience) {
    // Three stacked lines, in this order, every time.
    blocks.push({ text: role.title, style: 'roleTitle' });
    blocks.push({
      text: [role.company, role.location].filter(Boolean).join(', '),
      style: 'roleCompany',
    });
    blocks.push({
      text: `${role.startDate}${RANGE_SEPARATOR}${role.endDate}`,
      style: 'roleDates',
    });

    if (role.bullets.length > 0) {
      blocks.push({ ul: role.bullets, style: 'bullets', margin: [0, 4, 0, 10] });
    } else {
      blocks.push({ text: '', margin: [0, 0, 0, 10] });
    }
  }

  return blocks;
}

function educationBlocks(resume: ResumeJson): Content[] {
  const blocks: Content[] = [];

  for (const entry of resume.education) {
    blocks.push({ text: entry.institution, style: 'roleTitle' });
    blocks.push({
      text: [entry.degree, entry.field].filter(Boolean).join(', '),
      style: 'roleCompany',
    });
    blocks.push({ text: entry.years, style: 'roleDates', margin: [0, 0, 0, 10] });
  }

  return blocks;
}

function skillBlocks(resume: ResumeJson): Content[] {
  // One line per category, label and items as plain text on the same line, so
  // a parser reading line by line keeps them together.
  return resume.skills.map((group) => ({
    text: `${group.category}: ${group.items.join(', ')}`,
    style: 'skillLine',
  }));
}

function certificationBlocks(resume: ResumeJson): Content[] {
  return resume.certifications.map((cert) => ({
    text: [cert.name, cert.issuer, cert.year].filter(Boolean).join(', '),
    style: 'skillLine',
  }));
}

export function buildResumeDocDefinition(resume: ResumeJson): TDocumentDefinitions {
  const content: Content[] = [
    { text: resume.contact.name, style: 'name' },
    { text: contactLine(resume), style: 'contact' },
  ];

  const links = linkLine(resume);
  if (links) {
    content.push({ text: links, style: 'contact' });
  }

  if (resume.summary) {
    content.push({ text: resume.summary, style: 'summary' });
  }

  if (resume.experience.length > 0) {
    content.push(heading('Experience'), ...experienceBlocks(resume));
  }
  if (resume.education.length > 0) {
    content.push(heading('Education'), ...educationBlocks(resume));
  }
  if (resume.skills.length > 0) {
    content.push(heading('Skills'), ...skillBlocks(resume));
  }
  if (resume.certifications.length > 0) {
    content.push(heading('Certifications'), ...certificationBlocks(resume));
  }

  return {
    content,
    // One page where the content allows: the margins and sizes below are set
    // so a typical three-role resume lands on one.
    pageSize: 'A4',
    pageMargins: [40, 36, 40, 36],
    defaultStyle: { font: 'Roboto', fontSize: 10, lineHeight: 1.25 },
    styles: {
      name: { fontSize: 18, bold: true, margin: [0, 0, 0, 4] },
      contact: { fontSize: 9.5, margin: [0, 0, 0, 2] },
      summary: { fontSize: 10, margin: [0, 10, 0, 0] },
      sectionHeading: {
        fontSize: 11.5,
        bold: true,
        margin: [0, 14, 0, 6],
      },
      roleTitle: { fontSize: 11, bold: true },
      roleCompany: { fontSize: 10 },
      roleDates: { fontSize: 9.5 },
      bullets: { fontSize: 10 },
      skillLine: { fontSize: 10, margin: [0, 0, 0, 3] },
    },
  };
}

/** The exact filename the download uses. */
export function resumeFileName(company: string, role: string): string {
  const clean = (value: string) => value.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
  return `Jash_Mehta_Resume_${clean(company)}_${clean(role)}.pdf`;
}
