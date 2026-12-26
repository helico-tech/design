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
    // A design whose times are all 0 never moves, so it has nothing to change for people who want less movement.
    const moves = [...css.matchAll(/--ui-duration-\w+: ([\d.]+)/g)].some(([, time]) => Number(time) > 0);
    expect(css.includes('@media (prefers-reduced-motion: reduce)')).toBe(moves);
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

  test('gives every block the same weight, so that the last one wins', async () => {
    const css = await build(design);
    const selectors = [...css.matchAll(/^ *(\[data-design.*) \{$/gm)].map(([, selector = '']) => selector);
    const start = `[data-design='${design.id}']`;
    for (const selector of selectors) expect(selector.replace(/:where\(.*\)$/, '')).toBe(start);

    // What a person needs comes after what an app chooses.
    const chosen = Math.max(...[...css.matchAll(/\[data-(?:density|\w+-\w+)=/g)].map(({ index }) => index));
    expect(css.indexOf(':where([data-accent]:not(')).toBeGreaterThan(css.lastIndexOf(":where([data-accent='"));
    expect(css.indexOf('@media (pointer: coarse)')).toBeGreaterThan(chosen);
    expect(css.indexOf('@media (prefers-contrast: more)')).toBeGreaterThan(chosen);
  });

  const editSize = (copy: ReturnType<typeof copyDesign>, file: string, size: number): void =>
    copy.edit(`tokens/${file}.tokens.json`, (text) => {
      const tokens = JSON.parse(text) as Record<string, Record<string, unknown>>;
      tokens['ui']!['row'] = { $type: 'dimension', $value: { value: size, unit: 'px' } };
      return JSON.stringify(tokens);
    });

  test('refuses a size that is smaller for a finger than in relaxed', async () => {
    const copy = copyDesign(design.id);
    editSize(copy, 'density-relaxed', 60);
    await expect(build(copy)).rejects.toThrow(
      /--ui-row is \d+px on touch and 60px in the density "relaxed"\. Touch wins, so it must not be smaller/,
    );
  });

  test('keeps a size for a finger that is also the normal one, because compact is smaller', async () => {
    const copy = copyDesign(design.id);
    for (const [file, size] of [
      ['base', 50],
      ['density-compact', 30],
      ['density-relaxed', 50],
      ['pointer-coarse', 50],
    ] as const)
      editSize(copy, file, size);
    const css = await build(copy);
    expect(/@media \(pointer: coarse\) \{[^}]*\}/.exec(css)?.[0]).toContain('--ui-row: 50px;');
  });

  test('refuses a token file that nothing uses', async () => {
    const copy = copyDesign(design.id);
    copy.edit('tokens/forgotten.tokens.json', () => '{}');
    await expect(build(copy)).rejects.toThrow('not used by the resolver: forgotten.tokens.json');
  });
});
