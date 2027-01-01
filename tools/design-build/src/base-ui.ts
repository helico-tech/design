import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../../../packages/ui/src', import.meta.url));

/**
 * The parts of Base UI, and of the other packages, in the source of `ui`, for `optimizeDeps.include` of a Vite that serves that source. A dependency
 * that Vite finds late makes the page reload, in the middle of a test. Its own search does not help: that only runs
 * without a cache, and the cache does not know a new component.
 */
export const baseUiParts: readonly string[] = [
  ...new Set(
    globSync('**/*.{ts,tsx}', { cwd: source }).flatMap(
      (file) =>
        readFileSync(`${source}/${file}`, 'utf8').match(/(?<=\bfrom ')(?!\.|react(?:-dom)?[/'])[^']+(?=')/g) ?? [],
    ),
  ),
]
  .toSorted()
  .map((part) => `@helico-tech/ui > ${part}`);
