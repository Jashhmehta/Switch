const fs = require('fs');

// Vercel's build has no environment file: src/environments/ is gitignored.
// This writes one from the build environment.
//
// The throw is deliberate. A build that silently produces an app with empty
// keys is worse than one that fails.
const { SUPABASE_URL, SUPABASE_ANON_KEY, PRODUCTION } = process.env;
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_ANON_KEY at build time');
}
fs.mkdirSync('src/environments', { recursive: true });
const body = `export const environment = {
  production: ${PRODUCTION === 'true'},
  supabaseUrl: '${SUPABASE_URL}',
  supabaseAnonKey: '${SUPABASE_ANON_KEY}'
};
`;
fs.writeFileSync('src/environments/environment.ts', body);
fs.writeFileSync('src/environments/environment.development.ts', body);
