// Committed template. Copy to environment.ts and environment.development.ts
// and fill in the two values from the Supabase project settings.
//
// supabaseAnonKey is safe to ship in the browser bundle ONLY because Row Level
// Security is enabled on every table. See README.
export const environment = {
  production: true,
  supabaseUrl: '',
  supabaseAnonKey: '',
};
