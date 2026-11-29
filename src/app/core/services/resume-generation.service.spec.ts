import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../auth/auth.service';
import { NotConfiguredError, ResumeGenerationService } from './resume-generation.service';

/** Just enough of a Supabase session for the Authorization header. */
const SESSION = { access_token: 'test-token' };

function configure(): ResumeGenerationService {
  TestBed.configureTestingModule({
    providers: [{ provide: AuthService, useValue: { session: () => SESSION } }],
  });
  return TestBed.inject(ResumeGenerationService);
}

function sseStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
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
      /runs on the deployed app and needs an Anthropic API key/,
    );
  });

  it('treats a request that never arrives the same way', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const service = configure();
    await expect(service.generate('job-1', '')).rejects.toBeInstanceOf(NotConfiguredError);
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

  it('assembles the result from the event stream', async () => {
    const payload = JSON.stringify({
      resume: { contact: { name: 'Jash Mehta' } },
      coverage: { matched: ['SQL'], notMatched: [] },
      warnings: [],
    });
    // Split mid-value, and across a chunk boundary mid-line, which is what a
    // real stream does.
    const half = Math.floor(payload.length / 2);
    const events = [
      `data: ${JSON.stringify({ type: 'content_block_delta', delta: { type: 'text_delta', text: payload.slice(0, half) } })}\n`,
      `data: ${JSON.stringify({ type: 'content_block_delta', delta: { type: 'text_delta', text: payload.slice(half) } })}\n`,
      'data: [DONE]\n',
    ];
    const split = events.join('');

    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(sseStream([split.slice(0, 40), split.slice(40)]), { status: 200 }),
        ),
    );

    const service = configure();
    const result = await service.generate('job-1', '');
    expect(result.resume.contact.name).toBe('Jash Mehta');
    expect(result.coverage.matched).toEqual(['SQL']);
  });

  it('refuses output that is not readable JSON rather than downloading it', async () => {
    const events = `data: ${JSON.stringify({ type: 'content_block_delta', delta: { text: 'Sorry, I cannot do that.' } })}\n`;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(sseStream([events]), { status: 200 })),
    );

    const service = configure();
    await expect(service.generate('job-1', '')).rejects.toThrow(/readable JSON/);
  });
});
