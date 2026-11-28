/**
 * Supabase reports a failed magic link by redirecting back with error details
 * in the URL. auth-js only rewrites the URL after a successful exchange, so on
 * failure these parameters are still there to be read.
 *
 * They can arrive as query parameters or in the hash, depending on the flow, so
 * both are checked.
 */
export interface AuthRedirectError {
  error: string | null;
  code: string | null;
  description: string | null;
}

export const AUTH_ERROR_PARAMS = ['error', 'error_code', 'error_description'] as const;

function decode(value: string | null): string | null {
  if (value === null) {
    return null;
  }
  // Supabase encodes spaces as plus signs in error_description.
  return value.replace(/\+/g, ' ');
}

function fromSearchParams(params: URLSearchParams): AuthRedirectError | null {
  const error = params.get('error');
  const code = params.get('error_code');
  const description = params.get('error_description');
  if (!error && !code && !description) {
    return null;
  }
  return { error, code, description: decode(description) };
}

/** Reads auth error details out of a full or partial URL. */
export function readAuthError(url: string): AuthRedirectError | null {
  const [pathAndQuery, hash] = url.split('#');
  const query = pathAndQuery.includes('?') ? pathAndQuery.slice(pathAndQuery.indexOf('?') + 1) : '';

  const fromQuery = fromSearchParams(new URLSearchParams(query));
  if (fromQuery) {
    return fromQuery;
  }
  return hash ? fromSearchParams(new URLSearchParams(hash)) : null;
}

/**
 * The same details, wherever they are hiding: on this URL, or nested inside a
 * returnTo left behind by an earlier redirect.
 */
export function readAuthErrorDeep(url: string): AuthRedirectError | null {
  const direct = readAuthError(url);
  if (direct) {
    return direct;
  }
  const query = url.includes('?') ? url.slice(url.indexOf('?') + 1) : '';
  const returnTo = new URLSearchParams(query).get('returnTo');
  return returnTo ? readAuthError(returnTo) : null;
}

/** A message worth putting in front of the user. */
export function authErrorMessage(error: AuthRedirectError): string {
  if (error.description) {
    return error.description;
  }
  if (error.code) {
    return `Sign in failed: ${error.code}`;
  }
  return 'Sign in failed. Request a new link and try again.';
}

/** The same path with the auth parameters taken out, for use as returnTo. */
export function stripAuthParams(url: string): string {
  const [pathAndQuery] = url.split('#');
  const questionMark = pathAndQuery.indexOf('?');
  if (questionMark === -1) {
    return pathAndQuery;
  }
  const path = pathAndQuery.slice(0, questionMark);
  const params = new URLSearchParams(pathAndQuery.slice(questionMark + 1));
  for (const key of AUTH_ERROR_PARAMS) {
    params.delete(key);
  }
  params.delete('code');
  const rest = params.toString();
  return rest.length > 0 ? `${path}?${rest}` : path;
}
