import { readFileSync } from 'node:fs';
import path from 'node:path';
import { designPackages, uiDir } from '@helico-tech/design-build/paths';
import { loadSpecs, slotsJson } from '@helico-tech/design-build/specs';
import { buildTokensCss } from '@helico-tech/design-build/tokens';
import { publicTokens } from '@helico-tech/ui/tokens';
import { describe, expect, test } from 'vitest';
import { copyDesign } from './repo-copy.ts';

const build = ({ id, dir }: { id: string; dir: string }): Promise<string> =>
  buildTokensCss(id, path.join(dir, 'tokens'));
const colorsOf = (tokens: Record<string, Record<string, unknown>>): Record<string, unknown> =>
  (tokens['ui']?.['color'] ?? {}) as Record<string, unknown>;
/** Changes the light tokens of a design, as parsed JSON. */
const editLight = (id: string, change: (tokens: Record<string, Record<string, unknown>>) => void) => {
  const design = copyDesign(id);
  design.edit('tokens/light.tokens.json', (text) => {
    const tokens = JSON.parse(text) as Record<string, Record<string, unknown>>;
    change(tokens);
    return JSON.stringify(tokens);
  });
  return design;
};

test('the generated files are the ones in git', async () => {
  expect(readFileSync(path.join(uiDir, 'slots.json'), 'utf8')).toBe(slotsJson(await loadSpecs()));
});

describe.each(designPackages())('$id', (design) => {
  test('defines every public token, light and dark in one value', async () => {
    const css = await build(design);
    for (const name of Object.keys(publicTokens)) expect(css).toContain(`--ui-${name}: `);
    expect(css).toMatch(/--ui-color-text: light-dark\(/);
    expect(css).toContain("[data-accent='teal']");
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media (prefers-contrast: more)');
    expect(css).toBe(readFileSync(path.join(design.dir, 'src/tokens.gen.css'), 'utf8'));
  });

  test('says which public token is missing', async () => {
    const copy = editLight(design.id, (tokens) => {
      delete colorsOf(tokens)['canvas'];
    });
    await expect(build(copy)).rejects.toThrow(/--ui-color-canvas|ui\.color\.canvas/);
  });

  test('refuses a public name that is not in the contract', async () => {
    const copy = editLight(design.id, (tokens) => {
      colorsOf(tokens)['sparkle'] = {
        $type: 'color',
        $value: { colorSpace: 'srgb', components: [1, 0, 0] },
      };
    });
    await expect(build(copy)).rejects.toThrow(/sparkle/);
  });

  test('refuses a token file that nothing uses', async () => {
    const copy = copyDesign(design.id);
    copy.edit('tokens/forgotten.tokens.json', () => '{}');
    await expect(build(copy)).rejects.toThrow('not used by the resolver: forgotten.tokens.json');
  });
});
