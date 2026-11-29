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
  /**
   * Which Gemini model actually produced this. The strongest is tried first,
   * so a different name here means the preferred model was unavailable and
   * the output may be weaker.
   */
  model?: string;
}

export interface RuleViolation {
  rule: number;
  message: string;
}

/**
 * The model tried first. Only used to tell the user when a weaker fallback
 * produced their resume; the real list is discovered from Google at runtime.
 */
export const PREFERRED_MODEL = 'gemini-3.8-flash';

/** The daily free quota, which resets. */
export const RATE_LIMITED_MESSAGE = 'Daily free limit reached, resets tomorrow.';

/** The request never came back. Transient, like a busy model. */
export const UNREACHABLE_MESSAGE =
  'The request to generation timed out before it came back. Try again.';

/** Every model returned 503. Transient, and worth trying again soon. */
export const MODELS_BUSY_MESSAGE =
  "Google's free tier is busy right now, try again in a few minutes.";

/** What the function returns when no API key is configured. */
export interface NotConfigured {
  error: 'not_configured';
  message: string;
}

export const NOT_CONFIGURED_MESSAGE =
  'Resume generation runs on the deployed app and needs a Gemini API key.';
