import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';
import { bundleAsync } from 'lightningcss';
import { checkBudget } from './budget.ts';
import { fence } from './fence.ts';

/**
 * Bundles CSS entry files of a package from `src` to `dist`:
 * `node css.ts <package folder> <file>[:<name in dist>] ... [--components <folder in dist>] [--budget]`
 *
 * - `--components` also writes every other CSS file of `src` on its own, for an app that uses only a few components.
 * - `--budget` compares the weight after compression with `budget.ts`, of the first file and of each component. It needs
 *   `--components`.
 *
 * Runs after tsdown, which empties `dist`. No browser targets are given on purpose. With targets, `light-dark()` would be
 * rewritten into variables that a nested scheme does not reset. `@scope` becomes selectors, see `fence.ts`.
 */

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { components: { type: 'string' }, budget: { type: 'boolean' } },
});
const [folder, ...entries] = positionals;
if (!folder || entries.length === 0) {
  console.error('Usage: node css.ts <package folder> <file>[:<name in dist>] ... [--components <folder>] [--budget]');
  process.exit(1);
}

const kilobytes = (bytes: number): string => `${(bytes / 1024).toFixed(1)} kB`;

/** Returns the size after compression. */
async function bundle(source: string, target: string): Promise<number> {
  const from = path.resolve(folder!, 'src', source);
  const to = path.resolve(folder!, 'dist', target);
  const { code, warnings } = await bundleAsync({ filename: from, errorRecovery: false });
  // `@theme` belongs to Tailwind and passes through as it is. Everything else that is unknown is a mistake.
  const problems = warnings.filter(({ message }) => message !== 'Unknown at rule: @theme');
  if (problems.length > 0) {
    for (const { message, loc } of problems) console.error(`${loc.filename}:${loc.line}:${loc.column} ${message}`);
    process.exit(1);
  }
  // lightningcss sorts the layers and splits this line. Vite then moves the pieces of several files above their rules,
  // and `base` would come last. With the whole line at the top the order is fixed wherever the file is imported.
  const output = Buffer.concat([
    Buffer.from('@layer theme, base, components, utilities;\n\n'),
    // Without the space in front of the lines it is a tenth lighter.
    Buffer.from(fence(code.toString()).replaceAll(/\n\s+/g, '\n')),
  ]);
  mkdirSync(path.dirname(to), { recursive: true });
  writeFileSync(to, output);
  const compressed = gzipSync(output).length;
  console.log(`${path.relative(process.cwd(), to)}  ${kilobytes(output.length)}, compressed ${kilobytes(compressed)}`);
  return compressed;
}

const sizes: number[] = [];
for (const entry of entries) {
  const [source = '', target = source] = entry.split(':');
  // One after the other, so that the first mistake is the one that is printed.
  // oxlint-disable-next-line no-await-in-loop
  sizes.push(await bundle(source, target));
}

const parts = new Map<string, number>();
if (values.components) {
  const done = new Set(entries.map((entry) => entry.split(':')[0]));
  const files = readdirSync(path.resolve(folder, 'src')).filter((name) => name.endsWith('.css') && !done.has(name));
  for (const name of files) {
    // oxlint-disable-next-line no-await-in-loop
    parts.set(name.replace(/\.css$/, ''), await bundle(name, path.join(values.components, name)));
  }
}

if (values.budget) {
  const problems = checkBudget(sizes[0] ?? 0, parts);
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) process.exit(1);
}
