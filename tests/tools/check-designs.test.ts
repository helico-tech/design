import { rmSync } from 'node:fs';
import path from 'node:path';
import { checkDesign } from '@helico-tech/design-build/check-designs';
import { checkContrast } from '@helico-tech/design-build/contrast';
import { designPackages } from '@helico-tech/design-build/paths';
import { loadSpecs } from '@helico-tech/design-build/specs';
import { describe, expect, test } from 'vitest';
import { copyDesign, type DesignCopy } from './repo-copy.ts';

const specs = await loadSpecs();
const rule = (id: string, body: string): string =>
  `\n@layer components { @scope ([data-design='${id}']) to (:scope [data-design]) { ${body} } }\n`;
const append =
  (file: string, body: string) =>
  (design: DesignCopy): void =>
    design.edit(file, (css) => css + rule(design.id, body));

describe.each(designPackages())('$id', ({ id }) => {
  test('is complete', async () => {
    expect(checkDesign(copyDesign(id), specs)).toEqual([]);
    expect((await checkContrast(copyDesign(id))).problems).toEqual([]);
  });

  const mistakes: [name: string, message: string, make: (design: DesignCopy) => void][] = [
    ['a missing file', 'src/tooltip.css is missing', ({ dir }) => rmSync(path.join(dir, 'src/tooltip.css'))],
    [
      'a slot without a look',
      'no rule for the slot "tooltip-shortcut"',
      ({ edit }) => edit('src/tooltip.css', (css) => css.replaceAll("'tooltip-shortcut'", "'tooltip-shortcuts'")),
    ],
    [
      'a variant without a look',
      'no rule for data-variant="ghost"',
      ({ edit }) => edit('src/button.css', (css) => css.replaceAll("data-variant='ghost'", "data-variant='ghosts'")),
    ],
    [
      'a layer without a look',
      'no rule for data-layer="note"',
      ({ edit }) => edit('src/layer.css', (css) => css.replaceAll("data-layer='note'", "data-layer='notes'")),
    ],
    [
      'an element of a text without a look',
      'no rule for <blockquote>',
      ({ edit }) => edit('src/prose.css', (css) => css.replaceAll('blockquote', 'q')),
    ],
    [
      'a state without a look',
      'no rule for the state "loading"',
      ({ edit }) => {
        edit('src/button.css', (css) => css.replaceAll('[data-loading]', '[data-loads]'));
      },
    ],
    [
      'a state that a screenshot cannot force',
      `must also work as [data-look='focus']`,
      ({ editAll }) => editAll((css) => css.replaceAll(/\[data-look=['"]focus['"]\]/g, '[data-look-focus]')),
    ],
    [
      'a raw colour',
      'has the raw colour "#ff0000"',
      append('src/button.css', '[data-slot="button"] { color: #ff0000 }'),
    ],
    [
      'an unknown token',
      'uses --ui-color-tekst',
      append('src/button.css', '[data-slot="button"] { color: var(--ui-color-tekst) }'),
    ],
    [
      'movement that does not stop',
      'must use var(--ui-duration-*)',
      append('src/button.css', '[data-slot="button"] { transition: opacity 200ms }'),
    ],
    ['!important', 'needs no !important', append('src/button.css', '[data-slot="button"] { opacity: 1 !important }')],
    [
      'a file from elsewhere',
      'strict content policy',
      append('src/button.css', '[data-slot="button"] { cursor: url(x.cur) }'),
    ],
    ['a foreign variable', 'needs the prefix', append('src/button.css', '[data-slot="button"] { --mine: 1px }')],
    [
      'a rule for the whole page',
      'is not in @scope',
      ({ edit }) =>
        edit('src/button.css', (css) => `${css}\n@layer components { [data-slot='button'] { opacity: 1 } }`),
    ],
    [
      'another scope than the other designs have',
      'is not the scope of a design',
      ({ edit }) => edit('src/button.css', (css) => css.replace('(:scope [data-design])', '([data-design])')),
    ],
    [
      'the design itself in the middle of a selector',
      'only the first part of a selector',
      append('src/button.css', '[data-slot="button"] :scope { opacity: 1 }'),
    ],
    [
      'a rule outside the layer',
      'is not in @layer components',
      ({ edit }) => edit('src/button.css', (css) => `${css}\n[data-slot='button'] { opacity: 1 }`),
    ],
    [
      'an animation name that others may use',
      'is visible to the whole page',
      ({ edit }) => edit('src/button.css', (css) => `${css}\n@keyframes spin { to { rotate: 1turn } }`),
    ],
    [
      'an exception without a reason',
      'needs a reason after a colon',
      ({ edit }) => edit('src/button.css', (css) => `${css}\n/* @unstyled button-icon */`),
    ],
    [
      'an animation with a time of its own',
      'must use var(--ui-duration-*)',
      append('src/button.css', '[data-slot="button"] { animation: ui-spin 3s linear infinite }'),
    ],
    [
      'a look that only says what something is not',
      'no rule for the state "hover"',
      ({ editAll }) => editAll((css) => css.replaceAll(/(?<!:not\()(:hover\b)/g, ':not($1)')),
    ],
    [
      'a rule that changes nothing',
      'no rule for the slot "tooltip-shortcut"',
      ({ edit }) =>
        edit('src/tooltip.css', (css) =>
          css.replace(/(\[data-slot='tooltip-shortcut'\] \{)[^{}]*\}/, '$1 --_nothing: 0; }'),
        ),
    ],
    [
      'a variable that nothing reads',
      '--_nothing is set, and nothing uses it',
      append('src/button.css', '[data-slot="button"] { --_nothing: 0 }'),
    ],
    [
      'an attribute without a look',
      'src/toolbar.css: no rule for [data-pressed]',
      ({ editAll }) => editAll((css) => css.replaceAll('[data-pressed]', '[data-pushed]')),
    ],
    [
      'a file that nothing imports',
      'does not import tooltip.css',
      ({ edit }) => edit('src/styles.css', (css) => css.replace("@import './tooltip.css';", '')),
    ],
    [
      'a file that is not there',
      'imports ghost.css, which is not there',
      ({ edit }) => edit('src/styles.css', (css) => `${css}\n@import './ghost.css';`),
    ],
    [
      'a file from another package',
      'must import a file of this package',
      ({ edit }) => edit('src/styles.css', (css) => `@import 'elsewhere/styles.css';\n${css}`),
    ],
    ['no styles.css', 'src/styles.css is missing', ({ dir }) => rmSync(path.join(dir, 'src/styles.css'))],
    ['no index.ts', 'src/index.ts is missing', ({ dir }) => rmSync(path.join(dir, 'src/index.ts'))],
    ['CSS that no browser reads', 'src/button.css: ', ({ edit }) => edit('src/button.css', (css) => `${css}\n} a {`)],
    [
      'a question about every element',
      'asks :has() of every element',
      append('src/button.css', ':is(:focus-within, :has([data-x])) > [data-slot="button"] { opacity: 1 }'),
    ],
    [
      'a question about every element, in a rule in a rule',
      'asks :has() of every element',
      append('src/button.css', '[data-slot="button"] { :not([data-x]):has(> svg) & { opacity: 1 } }'),
    ],
    ...[
      ['a neighbour without a name', ':where([data-slot="prose"] :not([data-slot])) { &:is(h2 + *) { opacity: 1 } }'],
      ['two neighbours without a name', ':where([data-slot="prose"] :not([data-slot])) { h2 + & { opacity: 1 } }'],
      ['a neighbour that can be the row of a list', 'h3 + :is(p, div) { opacity: 1 }'],
      [
        'a part of the frame that waits for a table in the page',
        '[data-slot="app-shell-main"]:not(:has([data-slot="table"])) { + [data-region="contentFooter"] { opacity: 1 } }',
      ],
      [
        'a part of the frame that waits for a button somewhere in it',
        '[data-slot="app-shell-column"]:has(> [data-part="views"] [data-slot="button"]) [data-slot="app-shell-content"] { opacity: 1 }',
      ],
    ].map(([name, body]): [string, string, (design: DesignCopy) => void] => [
      name!,
      'makes Chromium look at every row of a table when one comes',
      append('src/button.css', body!),
    ]),
    [
      'an exception for a state that is not there',
      '@unstyled "button-label ajar" is not a slot and a state of it',
      ({ edit }) => edit('src/button.css', (css) => `${css}\n/* @unstyled button-label ajar: no doors here */`),
    ],
    [
      'an exception for something unknown',
      '@unstyled names "button-hat", which is no slot, state or attribute here',
      ({ edit }) => edit('src/button.css', (css) => `${css}\n/* @unstyled button-hat: nobody wears one */`),
    ],
    [
      'an exception for a slot that has a look',
      '"button" is @unstyled and has a rule',
      ({ edit }) => edit('src/button.css', (css) => `${css}\n/* @unstyled button: it is plain */`),
    ],
    [
      'an exception for a state that has a look',
      '"loading" is @unstyled and has a rule',
      ({ edit }) => edit('src/button.css', (css) => `${css}\n/* @unstyled loading: it is quick */`),
    ],
    [
      'a wrap that ends the cut of a long text',
      'Use text-wrap-style',
      append('src/text.css', '[data-slot="text"] { text-wrap: balance }'),
    ],
    [
      'a placeholder that Firefox does not paint',
      'Set --ui-color-text-placeholder on the input',
      append('src/text-field.css', '[data-slot="text-field-input"]::placeholder { color: var(--ui-color-text) }'),
    ],
    [
      'a font that it loads itself',
      'the app loads fonts',
      ({ edit }) => edit('src/button.css', (css) => `${css}\n@font-face { font-family: Own; src: local('Own') }`),
    ],
    [
      'a public token that it makes up',
      '--ui-color-tekst is not a public token',
      append('src/button.css', '[data-slot="button"] { --ui-color-tekst: inherit }'),
    ],
    [
      'an export with another name',
      `must export the design as "${id}"`,
      ({ edit }) => edit('src/index.ts', (code) => code.replace(`export const ${id}`, 'export const another')),
    ],
  ];

  test.each(mistakes)('finds %s', (_, message, make) => {
    const design = copyDesign(id);
    make(design);
    expect(checkDesign(design, specs).join('\n')).toContain(message);
  });

  test('lets a design name its neighbours, and an element around the page say what is in it', () => {
    const design = copyDesign(id);
    append(
      'src/button.css',
      `:where(h2) + :where([data-slot="prose"] p) { opacity: 1 }
       * + [data-slot="button"] { opacity: 1 }
       [data-slot="app-shell-main"]:has([data-slot="table"]) { opacity: 1 }
       [data-slot="app-shell-row"]:has([data-part="views"] svg) ~ * [data-slot="app-shell-content"] { opacity: 1 }`,
    )(design);
    expect(checkDesign(design, specs)).toEqual([]);
  });

  test('asks for the look of a drag, and knows the attribute that a component sets for it', () => {
    const design = copyDesign(id);
    design.editAll((css) => css.replaceAll('[data-dragging]', '[data-drags]'));
    const message = 'src/slider.css: no rule for the state "dragging" ([data-dragging])';
    expect(checkDesign(design, specs).join('\n')).toContain(message);
    append('src/slider.css', '[data-slot="slider-thumb"][data-dragging] { opacity: 1 }')(design);
    expect(checkDesign(design, specs).join('\n')).not.toContain(message);
  });

  test.each([
    [
      'text that is too weak',
      { pairs: [{ text: 'ui.color.border', grounds: ['ui.color.surface'], minimum: 4.5 }] },
      'ui.color.border on ui.color.surface is',
    ],
    [
      'a ground that one can see through',
      { pairs: [{ text: 'ui.color.text', grounds: ['ui.color.scrim'], minimum: 4.5 }] },
      '"ui.color.scrim" is see-through and needs a surface before it',
    ],
    ['an exception for no modifier', { exempt: { 'mood=grim': 'a guess' } }, 'there is no "mood=grim" to exempt'],
  ])('finds %s', async (_, wrong, message) => {
    const design = copyDesign(id);
    design.edit('tokens/contrast.json', () => JSON.stringify(wrong));
    expect((await checkContrast(design)).problems.join('\n')).toContain(message);
  });

  test.each([
    ['orange-line', 'teal-line', 'ui.color.orange-line and ui.color.teal-line are 0.0 apart'],
    ['diverging-1', 'diverging-7', 'ui.color.diverging-1 and 7 are 0.0 apart'],
    ['sequential-2', 'sequential-3', 'ui.color.sequential-2 and 3 differ 0.000 in lightness'],
  ])('finds that people cannot tell %s from %s', async (name, other, message) => {
    const design = copyDesign(id);
    design.edit('tokens/light.tokens.json', (text) => {
      const tokens = JSON.parse(text) as { ui: { color: Record<string, unknown> } };
      tokens.ui.color[name] = tokens.ui.color[other];
      return JSON.stringify(tokens);
    });
    expect((await checkContrast(design)).problems.join('\n')).toContain(message);
  });

  test('finds text that is only too weak with two settings together', async () => {
    const design = copyDesign(id);
    const grey = { $type: 'color', $value: { colorSpace: 'srgb', components: [0.5, 0.5, 0.5] } };
    const setColor = (file: string, name: string): void =>
      design.edit(`tokens/${file}.tokens.json`, (text) => {
        const tokens = JSON.parse(text) as { ui: { color?: Record<string, unknown> } };
        tokens.ui.color = { ...tokens.ui.color, [name]: grey };
        return JSON.stringify(tokens);
      });
    setColor('density-compact', 'border');
    setColor('pointer-coarse', 'raised');
    design.edit('tokens/contrast.json', () =>
      JSON.stringify({ pairs: [{ text: 'ui.color.border', grounds: ['ui.color.raised'], minimum: 1.01 }] }),
    );
    const problems = (await checkContrast(design)).problems.filter((problem) => problem.includes('ui.color.border on'));
    expect(problems).toEqual(
      ['light', 'dark'].map(
        (scheme) =>
          `${scheme}, density=compact, pointer=coarse: ui.color.border on ui.color.raised is 1.00, needs 1.01`,
      ),
    );
  });
});
