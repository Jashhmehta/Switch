import { createClient } from '@supabase/supabase-js';
// Explicit .js extension, and inside api/: under ESM, Node resolves relative
// specifiers literally, and Vercel transpiles this directory file by file
// rather than bundling it, so anything reached outside api/ is simply not
// there at runtime.
import { GENERATION_RULES } from './generation-rules.js';
// Type-only, so it is erased before Node ever sees it. That is why the
// deployed error named generation-rules and not this line.
import type { Database } from '../src/app/core/supabase/database.types';

export const maxDuration = 60;

/**
 * Resume generation.
 *
 * Reads the caller's profile with the caller's own access token, so RLS
 * applies exactly as it does in the browser. The service role key is never
 * used here, and no key of any kind is ever sent to the client.
 */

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

/**
 * Fetch-style, and exported by method name rather than as a default.
 *
 * Vercel reads a default export as the Node signature `(req, res) => void`
 * and discards whatever it returns, so returning a Response from one wrote
 * nothing and every request hung until the timeout. A named method export is
 * the Web signature: the returned Response is the response. It is also the
 * only one of the two that can stream, which this will need once the model
 * call is switched on.
 */
export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    // Deliberately not an error and never fake content: the UI reads this and
    // explains that the feature needs a key.
    return json({ error: 'not_configured', message: 'No Anthropic API key is configured.' }, 501);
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
      supabase.from('profile').select('*').limit(1).maybeSingle(),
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

  const system = [
    'You write resumes from a fixed set of facts. You never add to them.',
    GENERATION_RULES,
    'Return a single JSON object matching the GenerationResult interface: ' +
      '{ resume, coverage: { matched, notMatched: [{ keyword, reason }] }, warnings }. ' +
      'Return JSON only, with no surrounding prose.',
  ].join('\n\n');

  const context = {
    profile: profile.data ?? null,
    employment: employment.data ?? [],
    education: education.data ?? [],
    skills: skills.data ?? [],
    certifications: certifications.data ?? [],
    careerContext: careerContext.data?.content ?? '',
    job: job.data,
    customInstructions: body.customInstructions ?? '',
  };

  const upstream = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-5-5',
      max_tokens: 8000,
      stream: true,
      system,
      messages: [{ role: 'user', content: JSON.stringify(context) }],
    }),
  });

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => '');
    return json(
      { error: 'upstream_error', message: `The model call failed: ${upstream.status} ${detail}` },
      502,
    );
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      'content-type': 'text/event-stream',
      'cache-control': 'no-store',
    },
  });
}
