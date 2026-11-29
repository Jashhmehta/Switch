/** The shape the model is asked to return, and the renderer's only input. */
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
  /**
   * Rule violations still present after the retry, from the nine checks in
   * docs/RESUME_REFERENCE_EXAMPLES.md. Empty when the output is clean. The
   * resume still renders: seeing what to fix by hand beats discovering it
   * after sending.
   */
  violations?: RuleViolation[];
}

export interface RuleViolation {
  rule: number;
  message: string;
}

/** Shown when the free tier's rate limit is hit. */
export const RATE_LIMITED_MESSAGE = 'Gemini rate limit reached, try again shortly.';

/** What the function returns when no API key is configured. */
export interface NotConfigured {
  error: 'not_configured';
  message: string;
}

export const NOT_CONFIGURED_MESSAGE =
  'Resume generation runs on the deployed app and needs a Gemini API key.';
