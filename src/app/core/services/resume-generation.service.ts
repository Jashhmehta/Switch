import { inject, Injectable } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import type { GenerationResult } from '../../features/resume/resume.model';

/** Thrown when the deployment has no Anthropic API key. Not a failure. */
export class NotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotConfiguredError';
  }
}

interface StreamEvent {
  type?: string;
  delta?: { type?: string; text?: string };
}

/**
 * Calls the serverless function, which holds the key. Nothing here ever sees
 * an Anthropic key; the browser only ever sends the user's own Supabase
 * access token.
 */
@Injectable({ providedIn: 'root' })
export class ResumeGenerationService {
  private readonly auth = inject(AuthService);

  async generate(jobId: string, customInstructions: string): Promise<GenerationResult> {
    const session = this.auth.session();
    if (!session) {
      throw new Error('You are signed out. Sign in and try again.');
    }

    const response = await fetch('/api/generate-resume', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ jobId, customInstructions }),
    });

    if (response.status === 501) {
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      throw new NotConfiguredError(body?.message ?? 'No Anthropic API key is configured.');
    }

    if (!response.ok || !response.body) {
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      throw new Error(body?.message ?? `Generation failed with status ${response.status}.`);
    }

    return parseResult(await readStream(response.body));
  }
}

/** Collects the text deltas out of the model's event stream. */
async function readStream(body: ReadableStream<Uint8Array>): Promise<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let text = '';

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    // The last element may be a partial line, so it waits for the next chunk.
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (payload.length === 0 || payload === '[DONE]') continue;
      try {
        const event = JSON.parse(payload) as StreamEvent;
        if (event.type === 'content_block_delta' && event.delta?.text) {
          text += event.delta.text;
        }
      } catch {
        // A malformed event is skipped rather than failing the whole stream.
      }
    }
  }

  return text;
}

function parseResult(raw: string): GenerationResult {
  const trimmed = raw.trim();
  // The model is asked for JSON only, but a fenced block is a common slip.
  const unfenced = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/```$/, '');
  try {
    return JSON.parse(unfenced) as GenerationResult;
  } catch {
    throw new Error('The model did not return readable JSON. Nothing was downloaded.');
  }
}
