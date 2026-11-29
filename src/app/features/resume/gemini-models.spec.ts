import { describe, expect, it } from 'vitest';
import { FALLBACK_MODELS, modelEndpoint, rankModels } from '../../../../api/gemini-models';

describe('rankModels', () => {
  it('puts the highest version first', () => {
    expect(rankModels(['gemini-3.1-flash', 'gemini-3.8-flash', 'gemini-3.6-flash'])).toEqual([
      'gemini-3.8-flash',
      'gemini-3.6-flash',
      'gemini-3.1-flash',
    ]);
  });

  it('prefers full flash over flash-lite, whatever the version', () => {
    // A lower-version full model is still the stronger choice.
    expect(rankModels(['gemini-3.8-flash-lite', 'gemini-3.1-flash'])).toEqual([
      'gemini-3.1-flash',
      'gemini-3.8-flash-lite',
    ]);
  });

  it('drops anything outside the free flash family', () => {
    const ranked = rankModels([
      'gemini-3.8-flash',
      'gemini-3.8-pro',
      'gemini-3.8-flash-tts',
      'text-embedding-004',
      'gemini-3-flash-preview',
    ]);
    // Pro is paid, and the rest cannot return structured text.
    expect(ranked).toEqual(['gemini-3.8-flash']);
  });

  it('returns nothing rather than a guess when no name parses', () => {
    expect(rankModels(['something-else', 'gpt-4'])).toEqual([]);
  });
});

describe('FALLBACK_MODELS', () => {
  it('is ordered strongest first, and survives its own ranking', () => {
    expect(rankModels(FALLBACK_MODELS)).toEqual(FALLBACK_MODELS);
  });
});

describe('modelEndpoint', () => {
  it('builds the v1beta generateContent URL with no key in it', () => {
    const url = modelEndpoint('gemini-3.8-flash');
    expect(url).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent',
    );
    expect(url).not.toContain('key=');
  });
});
