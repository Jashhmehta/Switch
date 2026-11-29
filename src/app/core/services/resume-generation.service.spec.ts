import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../auth/auth.service';
import {
  ModelsBusyError,
  NotConfiguredError,
  RateLimitedError,
  ResumeGenerationService,
  UnreachableError,
} from './resume-generation.service';

/** Just enough of a Supabase session for the Authorization header. */
const SESSION = { access_token: 'test-token' };

function configure(): ResumeGenerationService {
  TestBed.configureTestingModule({
    providers: [{ provide: AuthService, useValue: { session: () => SESSION } }],
  });
  return TestBed.inject(ResumeGenerationService);
}

afterEach(() => {
  vi.unstubAllGlobals();
  TestBed.resetTestingModule();
});

describe('ResumeGenerationService', () => {
  it('reports a missing API key as NotConfiguredError, not a failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: 'not_configured',
            message: 'No Anthropic API key is configured.',
          }),
          { status: 501, headers: { 'content-type': 'application/json' } },
        ),
      ),
    );

    const service = configure();
    await expect(service.generate('job-1', '')).rejects.toBeInstanceOf(NotConfiguredError);
  });

  it.each([
    ['a missing function on localhost', 404],
    ['a deployment with no key', 501],
  ])('treats %s the same way', async (_label, status) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status })));

    const service = configure();
    await expect(service.generate('job-1', '')).rejects.toThrow(
      /runs on the deployed app and needs a Gemini API key/,
    );
  });

  it('treats a dropped request as transient, not as a missing key', async () => {
    // Generation can legitimately run for most of a minute, so a connection
    // that times out says nothing about whether a key is configured. Calling
    // it "not configured" is both wrong and sticky: it disables the button
    // until the page is reloaded.
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const service = configure();
    const error = await service.generate('job-1', '').catch((cause: unknown) => cause);
    expect(error).toBeInstanceOf(UnreachableError);
    expect(error).not.toBeInstanceOf(NotConfiguredError);
    expect((error as Error).message).toMatch(/timed out before it came back/i);
  });

  it('sends the caller’s own access token, never a key', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 501 }));
    vi.stubGlobal('fetch', fetchMock);

    const service = configure();
    await service.generate('job-1', 'lead with the demos').catch(() => undefined);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/generate-resume');
    const headers = init.headers as Record<string, string>;
    expect(headers['authorization']).toBe('Bearer test-token');
    expect(JSON.stringify(init.body)).toContain('lead with the demos');
  });

  it('returns the parsed result', async () => {
    const payload = {
      resume: { contact: { name: 'Jash Mehta' } },
      coverage: { matched: ['SQL'], notMatched: [] },
      warnings: [],
      violations: [],
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(payload), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );

    const service = configure();
    const result = await service.generate('job-1', '');
    expect(result.resume.contact.name).toBe('Jash Mehta');
    expect(result.coverage.matched).toEqual(['SQL']);
  });

  it('carries rule violations through to the caller', async () => {
    const payload = {
      resume: { contact: { name: 'Jash Mehta' } },
      coverage: { matched: [], notMatched: [] },
      warnings: [],
      violations: [{ rule: 5, message: 'Invented skill: "Kubernetes"' }],
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 })),
    );

    const service = configure();
    const result = await service.generate('job-1', '');
    expect(result.violations).toEqual([{ rule: 5, message: 'Invented skill: "Kubernetes"' }]);
  });

  it('reports a rate limit as retryable, not as a missing key', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ error: 'rate_limited' }), { status: 429 }),
        ),
    );

    const service = configure();
    const error = await service.generate('job-1', '').catch((cause: unknown) => cause);
    expect(error).toBeInstanceOf(RateLimitedError);
    expect(error).not.toBeInstanceOf(NotConfiguredError);
    expect((error as Error).message).toMatch(/daily free limit reached, resets tomorrow/i);
  });

  it('tells busy apart from out of quota', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify({ error: 'models_busy' }), { status: 503 })),
    );

    const service = configure();
    const error = await service.generate('job-1', '').catch((cause: unknown) => cause);
    expect(error).toBeInstanceOf(ModelsBusyError);
    expect(error).not.toBeInstanceOf(RateLimitedError);
    // Minutes, not tomorrow. Telling these apart is the whole point.
    expect((error as Error).message).toMatch(/busy right now, try again in a few minutes/i);
  });

  it('shows the real error for anything else', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: 'The model declined to answer (SAFETY).' }), {
          status: 502,
        }),
      ),
    );

    const service = configure();
    const error = await service.generate('job-1', '').catch((cause: unknown) => cause);
    expect((error as Error).message).toBe('The model declined to answer (SAFETY).');
    expect(error).not.toBeInstanceOf(ModelsBusyError);
    expect(error).not.toBeInstanceOf(RateLimitedError);
  });
});
