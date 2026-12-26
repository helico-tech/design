import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { root } from '../../design-build/src/paths.ts';
import { buildItems } from './items.ts';

/**
 * `pnpm registry [folder]` writes the registry in both forms that the shadcn CLI reads:
 *
 * - `r/<item>.json`, complete files: `npx shadcn add <folder>/r/cupertino-button.json`, or from any web server.
 * - `registry.json` and the files next to it, for `npx shadcn add <owner>/<repo>/cupertino-button` once this folder is
 *   the root of a branch or repo on GitHub.
 */

const [target, ...rest] = process.argv.slice(2);
if (rest.length > 0) {
  console.error('Usage: pnpm registry [folder]');
  process.exit(1);
}
const own = path.join(root, 'tools/registry/dist');
const out = target ? path.resolve(target) : own;

const items = await buildItems();
// Files of an item that no longer exists must go, but only from our own folder.
if (out === own) rmSync(own, { recursive: true, force: true });

const write = (file: string, content: string): void => {
  mkdirSync(path.dirname(path.join(out, file)), { recursive: true });
  writeFileSync(path.join(out, file), content);
};
const json = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;

for (const item of items) {
  write(`r/${item.name}.json`, json(item));
  for (const file of item.files) write(file.path, file.content);
}
write(
  'registry.json',
  json({
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    name: 'helico',
    homepage: 'https://github.com/helico-tech/design',
    // `undefined` is left out of JSON.
    items: items.map((item) => ({
      ...item,
      $schema: undefined,
      files: item.files.map((file) => ({ ...file, content: undefined })),
    })),
  }),
);
console.log(`${items.length} items in ${path.relative(process.cwd(), out)}`);
