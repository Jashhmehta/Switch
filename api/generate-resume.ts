import { createClient } from '@supabase/supabase-js';
import { candidateModels, modelEndpoint } from './gemini-models.js';
import { GENERATION_RULES } from './generation-rules.js';
import { REFERENCE_EXAMPLES } from './reference-examples.js';
import { RESUME_RESPONSE_SCHEMA, type GenerationResult } from './resume.model.js';
import {
  validateResume,
  violationsAsFeedback,
  type SourceFacts,
  type Violation,
} from './resume-validation.js';
// Type-only, so it is erased before Node sees it.
import type { Database } from '../src/app/core/supabase/database.types';

export const maxDuration = 60;

/**
 * Resume generation, on Gemini.
 *
 * Reads the caller's profile with the caller's own access token, so RLS
 * applies exactly as it does in the browser. No key of any kind reaches the
 * client.
 */

/**
 * Google's free tier returns 503 UNAVAILABLE under load often enough that a
 * single hardcoded model is not a working design. Each model is retried twice
 * with a short backoff, then the next one is tried, and only when every model
 * has been exhausted does this report failure.
 */
const BACKOFFS_MS = [2000, 5000];

/**
 * The function's own ceiling is 60s. Stop starting new attempts near that, so
 * a long fall-through returns a real message instead of being killed
 * mid-flight, which would look like the hang we already fixed once.
 */
const DEADLINE_MS = 35_000;

/**
 * Per request, because Node's fetch has no default timeout. Without it a
 * connection the other end never closes hangs until the platform kills the
 * function, which looks exactly like the earlier hang and tells the user
 * nothing. One attempt is never worth more than this.
 */
const ATTEMPT_TIMEOUT_MS = 15_000;

type EmploymentRow = Database['public']['Tables']['employment']['Row'];

interface RequestBody {
  jobId?: string;
  customInstructions?: string;
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2025-01-01' to 'Jan 2025', matching what the renderer expects. */
function monthYear(iso: string | null): string {
  if (!iso) return '';
  const [year, month] = iso.split('-');
  const index = Number(month) - 1;
  return index >= 0 && index < 12 ? `${MONTHS[index]} ${year}` : '';
}

/**
 * Two request shapes, because the docs give two.
 *
 * The structured-output guide nests the schema under
 * generationConfig.responseFormat.text, while the generateContent reference
 * lists generationConfig.responseMimeType plus responseJsonSchema. They
 * disagree, and there is no way to tell from the documentation alone which
 * this project's API version accepts, so the first is tried and the second is
 * used if the API rejects it as an invalid argument.
 */
function requestBodies(system: string, user: string): Record<string, unknown>[] {
  const base = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: user }] }],
  };
  return [
    {
      ...base,
      generationConfig: {
        responseFormat: {
          text: { mimeType: 'APPLICATION_JSON', schema: RESUME_RESPONSE_SCHEMA },
        },
      },
    },
    {
      ...base,
      generationConfig: {
        responseMimeType: 'application/json',
        responseJsonSchema: RESUME_RESPONSE_SCHEMA,
      },
    },
  ];
}

/** Why an attempt failed, which decides what the user is told. */
type FailureKind = 'busy' | 'rate_limited' | 'other';

interface GeminiCall {
  text?: string;
  model?: string;
  failure?: FailureKind;
  error?: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** One request to one model. No retries, no fall-through. */
async function callOnce(
  apiKey: string,
  model: string,
  system: string,
  user: string,
  budgetMs: number,
): Promise<GeminiCall> {
  let lastError = 'The model call failed.';

  for (const body of requestBodies(system, user)) {
    let response: Response;
    try {
      response = await fetch(modelEndpoint(model), {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          // A header, not ?key=, so the key never lands in a URL or a log line.
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(Math.max(1000, Math.min(ATTEMPT_TIMEOUT_MS, budgetMs))),
      });
    } catch (cause) {
      // A timeout or a dropped connection. Transient, like a 503, so the
      // retry and fall-through treat it the same way.
      const timedOut = cause instanceof Error && cause.name === 'TimeoutError';
      return {
        failure: 'busy',
        error: timedOut ? `${model} did not respond in time.` : `${model} could not be reached.`,
      };
    }

    if (response.status === 429) return { failure: 'rate_limited' };
    if (response.status === 503) return { failure: 'busy' };

    if (response.status === 400) {
      // Likely the other request shape. Keep the message and try it.
      lastError = await response.text().catch(() => 'Invalid argument');
      continue;
    }

    if (!response.ok) {
      return {
        failure: 'other',
        error: `Gemini returned ${response.status}: ${await response.text().catch(() => '')}`,
      };
    }

    const payload = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
      promptFeedback?: { blockReason?: string };
    };

    const blocked = payload.promptFeedback?.blockReason;
    if (blocked) {
      return { failure: 'other', error: `The model declined to answer (${blocked}).` };
    }

    const candidate = payload.candidates?.[0];
    if (candidate?.finishReason === 'MAX_TOKENS') {
      return {
        failure: 'other',
        error: 'The model ran out of output tokens, so the resume is incomplete.',
      };
    }

    const text = candidate?.content?.parts?.map((part) => part.text ?? '').join('') ?? '';
    if (text.trim().length === 0) {
      return { failure: 'other', error: 'The model returned nothing.' };
    }
    return { text, model };
  }

  return {
    failure: 'other',
    error: `Gemini rejected both documented request shapes. Last response: ${lastError}`,
  };
}

/**
 * Every model once, then every model again with a backoff.
 *
 * The obvious order, retrying one model twice before moving on, does not
 * work against a fixed time budget: the retries on the first model eat the
 * whole budget and the other models are never reached, which is the opposite
 * of falling through. Breadth first guarantees every model is tried before
 * any time is spent waiting, and the second pass gives a model that was
 * briefly busy its retry.
 */
async function callGemini(
  apiKey: string,
  system: string,
  user: string,
  startedAt: number,
): Promise<GeminiCall> {
  const models = await candidateModels(apiKey);
  let lastFailure: FailureKind = 'other';
  let lastError = 'No model was reachable.';

  for (let round = 0; round <= BACKOFFS_MS.length; round++) {
    // A pause before each retry round, not between individual models.
    if (round > 0) {
      const backoff = BACKOFFS_MS[round - 1];
      if (backoff === undefined) break;
      if (Date.now() - startedAt + backoff > DEADLINE_MS) break;
      await sleep(backoff);
    }

    let anyTransient = false;

    for (const model of models) {
      const remaining = DEADLINE_MS - (Date.now() - startedAt);
      if (remaining <= 0) return { failure: lastFailure, error: lastError };

      const call = await callOnce(apiKey, model, system, user, remaining);
      if (call.text) return call;

      lastFailure = call.failure ?? 'other';
      lastError = call.error ?? lastError;
      if (lastFailure === 'busy' || lastFailure === 'rate_limited') {
        anyTransient = true;
      }
    }

    // Every model failed for a reason that will not change on a retry.
    if (!anyTransient) break;
  }

  return { failure: lastFailure, error: lastError };
}

export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // Deliberately not an error and never fake content: the UI reads this and
    // explains that the feature needs a key.
    return json({ error: 'not_configured', message: 'No Gemini API key is configured.' }, 501);
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return json(
      { error: 'not_configured', message: 'Supabase is not configured for this deployment.' },
      501,
    );
  }

  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return json({ error: 'unauthorized', message: 'A Supabase access token is required.' }, 401);
  }

  let body: RequestBody;
  try {
    body = (await request.json()) as RequestBody;
  } catch {
    return json({ error: 'bad_request', message: 'Expected a JSON body.' }, 400);
  }
  if (!body.jobId) {
    return json({ error: 'bad_request', message: 'A jobId is required.' }, 400);
  }

  // The caller's token, so every read below is subject to their own RLS
  // policies rather than running with elevated rights.
  const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: user, error: userError } = await supabase.auth.getUser();
  if (userError || !user?.user) {
    return json({ error: 'unauthorized', message: 'That access token is not valid.' }, 401);
  }

  const [profile, employment, education, skills, certifications, careerContext, job] =
    await Promise.all([
      // Compensation is deliberately not selected. Current and target CTC have
      // no bearing on a resume and should not leave the database.
      supabase
        .from('profile')
        .select('full_name, email, phone, location, linkedin_url, github_url, headline')
        .limit(1)
        .maybeSingle(),
      supabase.from('employment').select('*').order('start_date', { ascending: false }),
      supabase.from('education').select('*'),
      supabase.from('skills').select('*'),
      supabase.from('certifications').select('*'),
      supabase.from('career_context').select('content').limit(1).maybeSingle(),
      supabase.from('jobs').select('*').eq('id', body.jobId).single(),
    ]);

  if (job.error || !job.data) {
    return json({ error: 'not_found', message: 'That job could not be read.' }, 404);
  }

  const roles = (employment.data ?? []) as EmploymentRow[];

  const facts: SourceFacts = {
    titles: [...new Set(roles.map((role) => role.title))],
    companies: [...new Set(roles.map((role) => role.company))],
    dates: [
      ...new Set([
        ...roles.map((role) => monthYear(role.start_date)),
        ...roles.map((role) => (role.is_current ? 'Present' : monthYear(role.end_date))),
        ...(education.data ?? []).flatMap((entry) =>
          [entry.start_year, entry.end_year].filter((y): y is number => y !== null).map(String),
        ),
      ]),
    ].filter(Boolean),
    skills: (skills.data ?? []).map((skill) => skill.name),
    prose: [
      careerContext.data?.content ?? '',
      ...roles.map((role) => role.description ?? ''),
      ...(certifications.data ?? []).map((cert) => `${cert.name} ${cert.issuer ?? ''}`),
      ...(education.data ?? []).map(
        (entry) => `${entry.institution} ${entry.degree ?? ''} ${entry.field ?? ''}`,
      ),
    ].join('\n'),
  };

  const system = [
    'You write resumes from a fixed set of facts. You never add to them.',
    GENERATION_RULES,
    REFERENCE_EXAMPLES,
    'Return a single JSON object matching the supplied schema, and nothing else.',
  ].join('\n\n');

  const context = {
    profile: profile.data ?? null,
    employment: roles,
    education: education.data ?? [],
    skills: skills.data ?? [],
    certifications: certifications.data ?? [],
    careerContext: careerContext.data?.content ?? '',
    job: job.data,
    customInstructions: body.customInstructions ?? '',
  };

  const user_prompt = JSON.stringify(context);

  // One generation, validated; one retry with the violations appended; then
  // render anyway and let the coverage panel show what is still wrong, which
  // is better than silently shipping it or refusing to produce anything.
  const startedAt = Date.now();
  let violations: Violation[] = [];
  let result: GenerationResult | null = null;
  let usedModel = '';
  let feedback = '';

  for (let attempt = 0; attempt < 2; attempt++) {
    const call = await callGemini(
      apiKey,
      system,
      feedback ? `${user_prompt}\n\n${feedback}` : user_prompt,
      startedAt,
    );

    if (!call.text) {
      if (call.failure === 'rate_limited') {
        return json(
          { error: 'rate_limited', message: 'Daily free limit reached, resets tomorrow.' },
          429,
        );
      }
      if (call.failure === 'busy') {
        return json(
          {
            error: 'models_busy',
            message: "Google's free tier is busy right now, try again in a few minutes.",
          },
          503,
        );
      }
      return json({ error: 'upstream_error', message: call.error ?? 'No output.' }, 502);
    }

    let parsed: GenerationResult;
    try {
      parsed = JSON.parse(call.text) as GenerationResult;
    } catch {
      return json(
        {
          error: 'bad_output',
          message: 'The model did not return readable JSON. Nothing was produced.',
        },
        502,
      );
    }

    result = parsed;
    usedModel = call.model ?? '';
    violations = validateResume(parsed.resume, facts);
    if (violations.length === 0) break;
    feedback = violationsAsFeedback(violations);

    // A second pass would run past the function's ceiling. Ship what there is,
    // with the violations attached, rather than returning nothing.
    if (Date.now() - startedAt > DEADLINE_MS) break;
  }

  if (!result) {
    return json({ error: 'upstream_error', message: 'No output.' }, 502);
  }

  return json({ ...result, violations, model: usedModel } satisfies GenerationResult, 200);
}
