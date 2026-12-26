import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { designPackages, root, uiDir } from './paths.ts';
import { loadSpecs, slotsJson } from './specs.ts';
import { buildTokensCss } from './tokens.ts';

/**
 * Writes the generated files: `slots.json` of ui and `src/tokens.gen.css` of every design.
 * `--check` writes nothing and fails when a file on disk is not what this would write.
 */

const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const unknown = args.filter((argument) => argument !== '--check');
if (unknown.length > 0) {
  console.error(`Unknown argument: ${unknown.join(' ')}. Usage: pnpm gen [--check]`);
  process.exit(1);
}

interface Output {
  file: string;
  build: () => Promise<string>;
}

const outputs: Output[] = [
  { file: path.join(uiDir, 'slots.json'), build: async () => slotsJson(await loadSpecs()) },
  ...designPackages().map(({ id, dir }) => ({
    file: path.join(dir, 'src/tokens.gen.css'),
    build: () => buildTokensCss(id, path.join(dir, 'tokens')),
  })),
];

const results = await Promise.all(
  outputs.map(async ({ file, build }) => {
    const name = path.relative(root, file);
    try {
      const content = await build();
      if (existsSync(file) && readFileSync(file, 'utf8') === content) return { ok: true, line: `same     ${name}` };
      if (checkOnly) return { ok: false, line: `OUTDATED ${name}. Run "pnpm gen"` };
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, content);
      return { ok: true, line: `wrote    ${name}` };
    } catch (error) {
      return { ok: false, line: `FAILED   ${name}\n${error instanceof Error ? error.message : String(error)}` };
    }
  }),
);
// One design with a mistake does not keep the files of the others from being written.
for (const { ok, line } of results) (ok ? console.log : console.error)(line);
if (results.some(({ ok }) => !ok)) process.exitCode = 1;
