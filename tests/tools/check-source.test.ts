import { designPackages } from '@helico-tech/design-build/paths';
import { afterAll, describe, expect, test } from 'vitest';
import { copyRepo } from '../fixtures/repo.ts';

/**
 * Breaks every rule about `ui`, the pages, foreign names and the specs, each in a place of its own, in a copy of the
 * repo. `pnpm check` must be happy before and name every mistake after. The rules for designs are in check-designs.
 */

const repo = copyRepo();
afterAll(repo.delete);
const check = (...designs: string[]) => repo.run('node', ['tools/design-build/src/check.ts', ...designs]);

const clean = await check();
const ui = 'packages/ui/src/broken';
const pages = 'apps/showcase/src/pages';

const mistakes: [name: string, file: string, content: string, message: string][] = [
  ['CSS in ui', `${ui}/looks.css`, 'a { gap: 0 }', 'ui has no component CSS'],
  ['a CSS import in ui', `${ui}/import.ts`, "import './looks.css';", 'imports CSS'],
  ['a class in ui', `${ui}/class.tsx`, 'export const a = <i className="big" />;', 'sets a class. Use a data-slot'],
  ['a class in props in ui', `${ui}/class-props.ts`, "export const a = { className: 'big' };", 'sets a class'],
  ['a look in props in ui', `${ui}/look.ts`, 'export const a = { style: { fontWeight: 700 } };', 'sets "fontWeight"'],
  [
    'a choice by a part of the name of a design',
    `${ui}/branch.ts`,
    "export const a = design.id.startsWith('cup');",
    'decides by the name of the design',
  ],
  ['the name of a design in ui', `${ui}/design.ts`, "export const a = id === 'cupertino';", 'names a design'],
  ['a private token in ui', `${ui}/token.ts`, "export const a = 'var(--cup-edge)';", 'is not a public token'],
  ['a colour in ui', `${ui}/colour.ts`, "export const a = '#ff0000';", "has the raw colour '#ff0000'"],
  [
    'a slot without a contract',
    `${ui}/slot.tsx`,
    'export const a = <i data-slot="lonely" />;',
    'packages/ui/src: the slot "lonely" is in no *.spec.ts',
  ],
  [
    'an attribute without a contract',
    'packages/ui/src/text/mood.tsx',
    'export const a = <i data-mood="" />;',
    'data-mood is in no *.spec.ts of this folder',
  ],
  [
    'an attribute without a contract beside slots that start with data-',
    'packages/ui/src/data-table/mood.tsx',
    'export const a = <i data-slot="data-table" data-tableau="" />;',
    'data-tableau is in no *.spec.ts of this folder',
  ],
  [
    'a contract without a slot',
    `${ui}/ghost.spec.ts`,
    "export const ghostSpec = { name: 'ghost', slots: ['ghost'], axes: {}, states: [], structural: true } as const;",
    'packages/ui/src: a *.spec.ts names "ghost", which no component has',
  ],
  ['CSS among the pages', `${pages}/looks.css`, 'a { gap: 0 }', 'a page is TypeScript only'],
  ['a CSS import in a page', `${pages}/import.tsx`, "import './looks.css';", 'imports CSS'],
  ['a class in a page', `${pages}/class.tsx`, 'export const a = <i className="big" />;', 'has a className'],
  ['a style in a page', `${pages}/style.tsx`, 'export const a = <i style={{ top: 0 }} />;', 'has a style'],
  ['a style in props in a page', `${pages}/spread.tsx`, 'export const a = { style: { top: 0 } };', 'has a style'],
  ['the name of a design in a page', `${pages}/design.tsx`, "export const a = 'Switchyard';", 'names a design'],
  [
    'a page that asks for the design',
    `${pages}/reads.tsx`,
    'export const a = settings.design;',
    'reads which design is open',
  ],
  [
    'a page that asks the document for the design',
    `${pages}/reads-document.tsx`,
    "export const a = document.documentElement.getAttribute('lang');",
    'reads which design is open',
  ],
  [
    'a page that reads a data attribute',
    `${pages}/reads-data.tsx`,
    "export const a = document.body.dataset['x'];",
    'reads which design is open',
  ],
  ['a colour in a page', `${pages}/colour.tsx`, "export const a = 'rgb(1 2 3)';", 'has the raw colour rgb('],
  ['a picture', 'apps/showcase/public/mark.png', '', 'no fonts or pictures'],
  ['a font', 'packages/design-cupertino/src/text.woff2', '', 'no fonts or pictures'],
  ['a name from the research', `${ui}/name-1.ts`, '// As in Kumo', '"Kumo", a name from the research'],
  ['another name from the research', `${ui}/name-2.ts`, '// As in Linear', '"Linear", a name from the research'],
  ['the address of a company', `${ui}/name-3.ts`, '// See linear.app', '"linear.app", a name from the research'],
  ['a name in capitals', `${ui}/name-4.ts`, '// The LINEAR theme', '"LINEAR", a name from the research'],
  ['a symbol of a system font', `${ui}/symbol.ts`, "export const a = '\u{100000}';", 'a symbol from a system font'],
  ['the look that the owner refused', `${ui}/refused.ts`, '// Liquid Glass', 'the owner decided against it'],
];

describe('source', () => {
  test('is right before it is broken', () => {
    expect(clean.output).toContain('ok      ui:');
    expect(clean.output).toContain('ok      pages:');
    expect(clean.output).toContain('ok      forbidden:');
    expect(clean.code, clean.output).toBe(0);
  });

  describe('broken', async () => {
    for (const [, file, content] of mistakes) repo.write(file, content);
    repo.remove(`${pages}/kit/button.tsx`);
    repo.edit(
      'packages/ui/src/structure.css',
      (css) =>
        `${css}\n@layer base { [data-slot='button'] { column-rule: 1px solid #123456; font-size: 3px; padding: 13px; opacity: 1 }
         [data-slot]::placeholder { opacity: 0.4; letter-spacing: 1px }
         h2 + * { order: 1 } }\n`,
    );
    const broken = await check();
    const lines = broken.output.split('\n').map((line) => line.trim());

    test('fails', () => expect(broken.code).toBe(1));

    test.each(mistakes)('finds %s', (_, file, __, message) => {
      // Some rules are about all of ui and say so instead of naming a file.
      const start = message.startsWith('packages/') ? '' : file;
      expect(lines.filter((line) => line.startsWith(start) && line.includes(message))).toHaveLength(1);
    });

    test.each([
      ['a component without a kit page', `${pages}/kit/button.tsx is missing: every component has a kit page`],
      ['a colour in structure.css', 'has the raw colour #123456'],
      ['a look in structure.css', '"font-size: 3px" is about looks and belongs in the designs'],
      ['a look that only a placeholder may have', '"opacity: 1" is about looks'],
      ['another look of a placeholder', '"opacity: 0.4" is about looks'],
      ['a look that a placeholder may not have', '"letter-spacing: 1px" is about looks'],
      ['a slow neighbour in structure.css', 'makes Chromium look at every row of a table when one comes'],
      ['a distance in structure.css', '"padding: 13px" is a fixed distance and belongs in the designs'],
    ])('finds %s', (_, message) => expect(broken.output).toContain(message));
  });

  test('refuses the name of a design that is not there', async () => {
    const { code, output } = await check('velvet');
    expect(code).toBe(1);
    const known = designPackages().map(({ id }) => id);
    expect(known).toContain('switchyard');
    expect(output).toContain(`There is no packages/design-velvet. Known: ${known.join(', ')}`);
  });
});

const spec = (fields: string): string => `export const spec = { ${fields} } as const;`;
const wrongSpecs: [name: string, content: string, message: string][] = [
  ['Capital', spec("name: 'Capital', slots: ['a-1'], axes: {}, states: []"), '"name" must be kebab-case'],
  ['elsewhere', spec("name: 'other', slots: ['a-2'], axes: {}, states: []"), 'the file must be other.spec.ts'],
  ['no-slots', spec("name: 'no-slots', slots: [], axes: {}, states: []"), '"slots" must be a list with at least one'],
  ['slot-name', spec("name: 'slot-name', slots: ['aB'], axes: {}, states: []"), 'slot "aB" must be kebab-case'],
  ['slot-twice', spec("name: 'slot-twice', slots: ['a-3', 'a-3'], axes: {}, states: []"), 'a slot is listed twice'],
  ['no-axes', spec("name: 'no-axes', slots: ['a-4'], states: []"), '"axes" must be an object'],
  [
    'axis-name',
    spec("name: 'axis-name', slots: ['a-5'], axes: { aB: ['x', 'y'] }, states: []"),
    'axis "aB" must be kebab-case',
  ],
  [
    'axis-short',
    spec("name: 'axis-short', slots: ['a-6'], axes: { size: ['md'] }, states: []"),
    'axis "size" needs at least two values',
  ],
  [
    'axis-twice',
    spec("name: 'axis-twice', slots: ['a-7'], axes: { size: ['md', 'md'] }, states: []"),
    'axis "size" lists a value twice',
  ],
  ['no-states', spec("name: 'no-states', slots: ['a-8'], axes: {}"), '"states" must be a list'],
  ['state-name', spec("name: 'state-name', slots: ['a-9'], axes: {}, states: ['dizzy']"), 'unknown state "dizzy"'],
  [
    'structural-no',
    spec("name: 'structural-no', slots: ['b-1'], axes: {}, states: [], structural: false"),
    '"structural" is true or a list of slots',
  ],
  [
    'structural-slot',
    spec("name: 'structural-slot', slots: ['b-2'], axes: {}, states: [], structural: ['b-3']"),
    '"structural" names "b-3", which is not a slot',
  ],
  ['extra-key', spec("name: 'extra-key', slots: ['b-4'], axes: {}, states: [], colours: []"), 'unknown key "colours"'],
  [
    'attribute-name',
    spec("name: 'attribute-name', slots: ['b-5'], axes: {}, states: [], attributes: { aB: [] }"),
    'attribute "aB" must be kebab-case',
  ],
  [
    'attribute-values',
    spec("name: 'attribute-values', slots: ['b-6'], axes: {}, states: [], attributes: { mood: 'grim' }"),
    'attribute "mood" needs a list of values',
  ],
  [
    'attribute-state',
    spec("name: 'attribute-state', slots: ['b-7'], axes: {}, states: ['open'], attributes: { open: [] }"),
    'attribute "open" is a state too',
  ],
  [
    'attribute-axis',
    spec("name: 'attribute-axis', slots: ['b-8'], axes: { tone: ['a', 'b'] }, states: [], attributes: { tone: [] }"),
    'attribute "tone" is an axis too',
  ],
  [
    'optional-name',
    spec("name: 'optional-name', slots: ['b-9'], axes: {}, states: [], optional: ['mood']"),
    '"optional" names "mood", which is not in "attributes"',
  ],
  ['two-exports', `${spec('')} export const other = {};`, 'must export exactly one spec'],
  [
    'shared-slot',
    spec("name: 'shared-slot', slots: ['tooltip'], axes: {}, states: []"),
    'slot "tooltip" belongs to both',
  ],
];

describe('specs', async () => {
  for (const [name, content] of wrongSpecs) repo.write(`packages/ui/src/broken/${name}.spec.ts`, content);
  const broken = await check();

  test('a wrong spec stops the check', () => expect(broken.code).not.toBe(0));

  test.each(wrongSpecs)('finds the mistake in %s', (name, _, message) => {
    const line = broken.output.split('\n').find((text) => text.includes(message));
    expect(line).toBeDefined();
    if (name !== 'shared-slot') expect(line).toContain(`broken/${name}.spec.ts: `);
  });
});
