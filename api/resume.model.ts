/**
 * The generation contract, duplicated from
 * src/app/features/resume/resume.model.ts on purpose.
 *
 * api/ has to be self-contained: Vercel transpiles this directory file by
 * file rather than bundling it, so a specifier reaching into the Angular
 * source tree points at something that was never deployed. Keep the two in
 * step by hand; the shape is fixed by the spec and does not move.
 */

export interface ResumeJson {
  contact: {
    name: string;
    email: string;
    phone: string;
    location: string;
    linkedin?: string;
    github?: string;
  };
  summary: string;
  skills: { category: string; items: string[] }[];
  experience: {
    title: string; // never altered from the profile
    company: string;
    location?: string;
    startDate: string; // 'Jan 2025'
    endDate: string; // 'Present'
    bullets: string[];
  }[];
  education: { institution: string; degree: string; field?: string; years: string }[];
  certifications: { name: string; issuer?: string; year?: string }[];
}

export interface GenerationResult {
  resume: ResumeJson;
  coverage: { matched: string[]; notMatched: { keyword: string; reason: string }[] };
  warnings: string[];
  /** Rule violations left after the retry. Empty when the output is clean. */
  violations?: { rule: number; message: string }[];
  /** Which model produced this. A fallback model may be weaker. */
  model?: string;
}

/**
 * The schema sent to Gemini for structured output. Only the keywords the
 * structured-output docs list as supported: type, properties, required,
 * items, description. No additionalProperties, no $ref, nothing recursive.
 * Optional fields are simply left out of `required`.
 */
export const RESUME_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    resume: {
      type: 'object',
      properties: {
        contact: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string' },
            location: { type: 'string' },
            linkedin: { type: 'string' },
            github: { type: 'string' },
          },
          required: ['name', 'email', 'phone', 'location'],
        },
        summary: {
          type: 'string',
          description: 'Three to five sentences. States the bridge, then proves it.',
        },
        skills: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              category: { type: 'string' },
              items: { type: 'array', items: { type: 'string' } },
            },
            required: ['category', 'items'],
          },
        },
        experience: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: {
                type: 'string',
                description: 'Exactly the designation from the profile. Never changed.',
              },
              company: { type: 'string' },
              location: { type: 'string' },
              startDate: { type: 'string', description: "Format 'Jan 2025'." },
              endDate: { type: 'string', description: "Format 'Mar 2026', or 'Present'." },
              bullets: { type: 'array', items: { type: 'string' } },
            },
            required: ['title', 'company', 'startDate', 'endDate', 'bullets'],
          },
        },
        education: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              institution: { type: 'string' },
              degree: { type: 'string' },
              field: { type: 'string' },
              years: { type: 'string' },
            },
            required: ['institution', 'degree', 'years'],
          },
        },
        certifications: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              issuer: { type: 'string' },
              year: { type: 'string' },
            },
            required: ['name'],
          },
        },
      },
      required: ['contact', 'summary', 'skills', 'experience', 'education', 'certifications'],
    },
    coverage: {
      type: 'object',
      properties: {
        matched: {
          type: 'array',
          items: { type: 'string' },
          description: 'Job description keywords the candidate genuinely covers.',
        },
        notMatched: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              keyword: { type: 'string' },
              reason: { type: 'string' },
            },
            required: ['keyword', 'reason'],
          },
          description: 'Keywords deliberately left unaddressed, and why.',
        },
      },
      required: ['matched', 'notMatched'],
    },
    warnings: {
      type: 'array',
      items: { type: 'string' },
      description: 'Custom instructions refused because they would break a rule.',
    },
  },
  required: ['resume', 'coverage', 'warnings'],
} as const;
