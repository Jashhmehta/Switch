const fs = require('fs');

// Vercel's build has no environment file: src/environments/ is gitignored.
// This writes one from the build environment.
//
// The throw is deliberate. A build that silently produces an app with empty
// keys is worse than one that fails.
const { SUPABASE_URL, SUPABASE_ANON_KEY, PRODUCTION, CI, VERCEL } = process.env;
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_ANON_KEY at build time');
}

// On a build server there is nothing to protect, so always write. Locally,
// an existing file is the developer's own and is never overwritten: running
// npm run build must not replace a working environment.development.ts with
// whatever happens to be in the shell.
const onBuildServer = Boolean(CI || VERCEL);

fs.mkdirSync('src/environments', { recursive: true });
const body = `export const environment = {
  production: ${PRODUCTION === 'true'},
  supabaseUrl: '${SUPABASE_URL}',
  supabaseAnonKey: '${SUPABASE_ANON_KEY}'
};
`;

for (const file of [
  'src/environments/environment.ts',
  'src/environments/environment.development.ts',
]) {
  if (!onBuildServer && fs.existsSync(file)) {
    console.log(`set-env: keeping existing ${file}`);
    continue;
  }
  fs.writeFileSync(file, body);
  console.log(`set-env: wrote ${file}`);
}
