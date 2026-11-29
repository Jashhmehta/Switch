import { inject, Injectable } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import {
  NOT_CONFIGURED_MESSAGE,
  RATE_LIMITED_MESSAGE,
  type GenerationResult,
} from '../../features/resume/resume.model';

/**
 * Thrown when generation cannot run here at all, rather than having failed.
 *
 * Three cases are the same thing from the user's side: the deployment has no
 * Gemini key (501), the function is not there to answer (404, which is what
 * `ng serve` gives, since it does not run serverless functions), or the request
 * never reached it. None of them is worth showing a status code for.
 */
export class NotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotConfiguredError';
  }
}

/** The free tier's quota, which resets. Worth retrying, unlike the above. */
export class RateLimitedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RateLimitedError';
  }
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

    let response: Response;
    try {
      response = await fetch('/api/generate-resume', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ jobId, customInstructions }),
      });
    } catch {
      // The request never reached the function. Nothing here can tell that
      // apart from the function not existing.
      throw new NotConfiguredError(NOT_CONFIGURED_MESSAGE);
    }

    if (response.status === 501 || response.status === 404) {
      throw new NotConfiguredError(NOT_CONFIGURED_MESSAGE);
    }

    if (response.status === 429) {
      throw new RateLimitedError(RATE_LIMITED_MESSAGE);
    }

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      throw new Error(body?.message ?? `Generation failed with status ${response.status}.`);
    }

    // Not a stream: the output is validated against the nine rules server side,
    // and retried once, before anything comes back. That needs the whole
    // document, so there is nothing to stream.
    return (await response.json()) as GenerationResult;
  }
}
