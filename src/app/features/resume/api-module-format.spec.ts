import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

/**
 * The serverless function is TypeScript using ESM syntax, but it lives in the
 * same npm package as the app, which has no "type" field and so is CommonJS.
 *
 * Vercel transpiles the file and Node then decides how to parse the output
 * from the nearest package.json. Without "type": "module" beside it, every
 * request died at line 1 with "Cannot use import statement outside a module",
 * so the 501 guard never ran and the browser saw a 500 instead.
 *
 * Nothing in `ng build`, `ng test` or `ng lint` loads this file, so none of
 * them could catch it.
 *
 * Note the flag on the child process below. Node 24 reparses a typeless .js
 * file as ESM when it fails to parse as CommonJS, so on a modern local Node
 * the broken version loads anyway, with only a MODULE_TYPELESS_PACKAGE_JSON
 * warning. That fallback is exactly what the deployed runtime did not do, and
 * it is why this bug reached production looking fine locally. Disabling it is
 * what makes this test reproduce the failure rather than describe it.
 */

const ROOT = resolve(__dirname, '../../../..');
const API_DIR = join(ROOT, 'api');
const FUNCTION_SOURCE = join(API_DIR, 'generate-resume.ts');

/** Walks up for the package.json that governs a file, as Node does. */
function nearestPackageType(fromDir: string): string | undefined {
  let dir = fromDir;
  for (;;) {
    try {
      const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as {
        type?: string;
      };
      return pkg.type;
    } catch {
      const parent = dirname(dir);
      if (parent === dir) return undefined;
      dir = parent;
    }
  }
}

describe('serverless function module format', () => {
  it('uses ESM syntax', () => {
    const source = readFileSync(FUNCTION_SOURCE, 'utf8');
    expect(source).toMatch(/^import .+ from /m);
    // A named method export, not a default: Vercel reads a default export as
    // the Node (req, res) signature and discards the Response it returns.
    expect(source).toMatch(/^export async function POST\(/m);
    expect(source).not.toMatch(/^export default /m);
  });

  it('is governed by a package.json that declares type: module', () => {
    expect(nearestPackageType(API_DIR)).toBe('module');
  });

  it('loads and answers 501 on a runtime that will not guess the module type', () => {
    // Transpiled file by file into a mirror of api/, NOT bundled. Vercel does
    // not bundle this directory, so bundling here would quietly inline every
    // relative import and hide the two faults that actually broke production:
    // a specifier reaching outside api/, and one missing its .js extension.
    // Both show up as ERR_MODULE_NOT_FOUND only when the files stay separate.
    const script = `
      import { build } from 'esbuild';
      import { copyFileSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
      import { join } from 'node:path';
      import { pathToFileURL } from 'node:url';

      const apiDir = ${JSON.stringify(API_DIR)};
      // Inside the project, so bare specifiers resolve from node_modules the
      // way they do from /var/task on the deployment.
      const outDir = mkdtempSync(join(apiDir, '__fn-'));
      try {
        const sources = readdirSync(apiDir)
          .filter((f) => f.endsWith('.ts'))
          .map((f) => join(apiDir, f));

        await build({
          entryPoints: sources,
          outdir: outDir,
          format: 'esm',
          platform: 'node',
          target: 'node20',
          bundle: false,
        });
        // The package.json that tells Node how to parse the output travels
        // with it, exactly as it does into the deployment.
        copyFileSync(join(apiDir, 'package.json'), join(outDir, 'package.json'));

        delete process.env.ANTHROPIC_API_KEY;
        const { POST } = await import(
          pathToFileURL(join(outDir, 'generate-resume.js')).href
        );
        const response = await POST(
          new Request('https://example.com/api/generate-resume', {
            method: 'POST',
            body: JSON.stringify({ jobId: 'job-1' }),
          }),
        );
        process.stdout.write(
          JSON.stringify({ status: response.status, body: await response.json() }),
        );
      } finally {
        rmSync(outDir, { recursive: true, force: true });
      }
    `;

    const output = execFileSync(
      process.execPath,
      ['--no-experimental-detect-module', '--input-type=module', '-e', script],
      { cwd: ROOT, encoding: 'utf8' },
    );

    expect(JSON.parse(output)).toEqual({
      status: 501,
      body: { error: 'not_configured', message: 'No Anthropic API key is configured.' },
    });
  }, 60000);

  it('keeps every relative import inside api/, with an explicit extension', () => {
    const source = readFileSync(FUNCTION_SOURCE, 'utf8');
    // Type-only imports are erased before Node sees them, so they are exempt.
    const runtimeImports = [...source.matchAll(/^import\s+(?!type\s)[^;]*?from\s+'([^']+)'/gm)].map(
      (match) => match[1],
    );

    expect(runtimeImports.length).toBeGreaterThan(0);
    for (const specifier of runtimeImports) {
      if (!specifier.startsWith('.')) continue; // a package, resolved from node_modules
      expect(specifier, `${specifier} must stay inside api/`).not.toMatch(/\.\.\//);
      expect(specifier, `${specifier} needs an explicit extension`).toMatch(/\.js$/);
    }
  });
});
