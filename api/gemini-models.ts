/**
 * Model selection for the free tier.
 *
 * The list is discovered at request time from Google's ListModels endpoint
 * rather than hardcoded, so it follows renames and deprecations without a
 * deploy. The static list below is only the fallback for when that call
 * itself fails, and holds names taken from Google's models page.
 */

const API_ROOT = 'https://generativelanguage.googleapis.com/v1beta';

/** Discovery is a convenience; it never gets to be the slow part. */
const LIST_TIMEOUT_MS = 5000;

/**
 * Documented names, strongest first, used only when ListModels is unreachable.
 * From the models page, all marked stable at the time of writing.
 */
export const FALLBACK_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
];

interface ListedModel {
  name?: string;
  supportedGenerationMethods?: string[];
}

/** Families that cannot return structured text, whatever else they do. */
const EXCLUDED = /(tts|live|embedding|aqa|imagen|image-generation|vision)/i;

/**
 * Free tier means the flash family. Pro is excluded deliberately rather than
 * tried and rejected, so a paid model is never reached by accident.
 */
const FLASH = /^gemini-(\d+(?:\.\d+)?)-flash(-lite)?$/;

/** Strongest first: higher version wins, and full flash beats flash-lite. */
export function rankModels(names: string[]): string[] {
  return names
    .map((name) => {
      const match = FLASH.exec(name);
      if (!match) return null;
      return { name, version: Number(match[1]), lite: Boolean(match[2]) };
    })
    .filter((entry): entry is { name: string; version: number; lite: boolean } => entry !== null)
    .sort((a, b) => {
      if (a.lite !== b.lite) return a.lite ? 1 : -1;
      return b.version - a.version;
    })
    .map((entry) => entry.name);
}

/** Cached for the life of a warm instance; it changes on Google's timescale. */
let cached: string[] | null = null;

export async function candidateModels(apiKey: string): Promise<string[]> {
  if (cached) return cached;

  try {
    const response = await fetch(`${API_ROOT}/models`, {
      headers: { 'x-goog-api-key': apiKey },
      // Node's fetch has no default timeout. Without this, a connection
      // Google never closes hangs the whole function.
      signal: AbortSignal.timeout(LIST_TIMEOUT_MS),
    });
    if (!response.ok) {
      return FALLBACK_MODELS;
    }

    const payload = (await response.json()) as { models?: ListedModel[] };
    const usable = (payload.models ?? [])
      .filter((model) => model.supportedGenerationMethods?.includes('generateContent'))
      .map((model) => (model.name ?? '').replace(/^models\//, ''))
      .filter((name) => name.length > 0 && !EXCLUDED.test(name));

    const ranked = rankModels(usable);
    if (ranked.length === 0) {
      return FALLBACK_MODELS;
    }
    cached = ranked;
    return ranked;
  } catch {
    // Discovery is a convenience. Never let it be the thing that fails.
    return FALLBACK_MODELS;
  }
}

export function modelEndpoint(model: string): string {
  return `${API_ROOT}/models/${model}:generateContent`;
}
