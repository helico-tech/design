import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';
import { bundleAsync } from 'lightningcss';
import { fence } from './fence.ts';

/**
 * Bundles CSS entry files of a package from `src` to `dist`:
 * `node css.ts <package folder> <file>[:<name in dist>] ... [--components <folder in dist>] [--limit <kB>]`
 *
 * - `--components` also writes every other CSS file of `src` on its own, for an app that uses only a few components.
 * - `--limit` is the most that the first file may weigh after compression. A design grows with every component, so a new
 *   limit is a decision and not an accident.
 *
 * Runs after tsdown, which empties `dist`. No browser targets are given on purpose. With targets, `light-dark()` would be
 * rewritten into variables that a nested scheme does not reset. `@scope` becomes selectors, see `fence.ts`.
 */

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { components: { type: 'string' }, limit: { type: 'string' } },
});
const [folder, ...entries] = positionals;
if (!folder || entries.length === 0) {
  console.error(
    'Usage: node css.ts <package folder> <file>[:<name in dist>] ... [--components <folder>] [--limit <kB>]',
  );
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
    Buffer.from(fence(code.toString())),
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

if (values.components) {
  const done = new Set(entries.map((entry) => entry.split(':')[0]));
  const files = readdirSync(path.resolve(folder, 'src')).filter((name) => name.endsWith('.css') && !done.has(name));
  // oxlint-disable-next-line no-await-in-loop
  for (const name of files) await bundle(name, path.join(values.components, name));
}

const limit = Number(values.limit ?? Infinity) * 1024;
const [size = 0] = sizes;
if (size > limit) {
  console.error(
    `${entries[0]} is ${kilobytes(size)} after compression, and the limit is ${kilobytes(limit)}. ` +
      'Make it smaller, or raise --limit in package.json and say why.',
  );
  process.exit(1);
}
