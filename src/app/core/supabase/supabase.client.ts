import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

/** True once both environment values have been filled in. */
export const isSupabaseConfigured = (): boolean =>
  environment.supabaseUrl.length > 0 && environment.supabaseAnonKey.length > 0;

// createClient rejects empty strings, so an unconfigured checkout would throw
// at module load and show a blank page instead of the login screen's notice.
// These stand-ins keep the app bootable; every call still fails and is caught.
const PLACEHOLDER_URL = 'http://localhost:54321';
const PLACEHOLDER_KEY = 'supabase-anon-key-not-configured';

/**
 * The single Supabase client for the app.
 *
 * The anon key is public and ships in the browser bundle. That is only safe
 * because Row Level Security is enabled on every table, so a request without a
 * session reads nothing. See README.
 */
export const supabase: SupabaseClient = createClient(
  environment.supabaseUrl || PLACEHOLDER_URL,
  environment.supabaseAnonKey || PLACEHOLDER_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
    },
  },
);

// Confirms at a glance which project the client is pointed at. The anon key is
// deliberately not logged.
console.info('[supabase] project url:', environment.supabaseUrl || '(not configured)');
