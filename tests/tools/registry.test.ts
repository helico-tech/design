import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { designPackages, root, uiDir } from '@helico-tech/design-build/paths';
import { loadSpecs } from '@helico-tech/design-build/specs';
import { afterAll, describe, expect, test } from 'vitest';
import { buildItems } from '../../tools/registry/src/items.ts';
import { copyRepo } from '../fixtures/repo.ts';

const items = await buildItems();
const components = (await loadSpecs())
  .map(({ name }) => name)
  .filter((name) => existsSync(path.join(uiDir, 'src', name, `${name}.spec.ts`)));

test('has one item for each design, and one for each component in it', () => {
  const expected = designPackages().flatMap(({ id }) => [id].concat(components.map((name) => `${id}-${name}`)));
  expect(new Set(items.map(({ name }) => name))).toEqual(new Set(expected));
  expect(items).toHaveLength(expected.length);
});

test('the same file is the same in every item, so that a later install changes nothing', () => {
  const contents = new Map<string, string>();
  for (const { files } of items) {
    for (const { target, content } of files) {
      expect(contents.get(target) ?? content, target).toBe(content);
      contents.set(target, content);
    }
  }
});

describe.each(items)('$name', ({ files, css, docs, dependencies }) => {
  const targets = new Set(files.map(({ target }) => target));

  test('needs nothing of this repo', () => {
    for (const { target, content } of files) {
      expect(content, target).not.toMatch(/from ['"]@helico-tech\//);
      // A test runner of the app would take it for a test.
      expect(target).not.toMatch(/\.(?:spec|test)\./);
    }
    expect(dependencies.every((name) => /^(?:@[\w-]+\/)?[\w-]+@\S+$/.test(name))).toBe(true);
  });

  test('imports exactly the CSS that it brings, and says so to an app without components.json', () => {
    const imported = Object.keys(css).map((line) => /^@import "\.\/(.+)"$/.exec(line)?.[1]);
    expect(new Set(imported)).toEqual(new Set([...targets].filter((target) => target.endsWith('.css'))));
    for (const line of Object.keys(css)) expect(docs).toContain(`${line};`);
  });
});

test('every item compiles alone, with the strictest flags that an app has', () => {
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'registry-')));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));
  symlinkSync(path.join(uiDir, 'node_modules'), path.join(dir, 'node_modules'));
  for (const { name, files } of items) {
    for (const { target, content } of files) {
      const file = path.join(dir, name, target);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, content);
    }
  }
  writeFileSync(
    path.join(dir, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'ES2023',
        lib: ['ES2023', 'DOM', 'DOM.Iterable'],
        module: 'ESNext',
        moduleResolution: 'bundler',
        jsx: 'react-jsx',
        types: [],
        noEmit: true,
        strict: true,
        skipLibCheck: true,
        verbatimModuleSyntax: true,
        erasableSyntaxOnly: true,
        noUncheckedIndexedAccess: true,
        noUnusedLocals: true,
        noUnusedParameters: true,
        noFallthroughCasesInSwitch: true,
      },
      include: items.map(({ name }) => name),
    }),
  );
  let output = '';
  try {
    execFileSync(path.join(root, 'node_modules/.bin/tsc'), ['-p', dir], { encoding: 'utf8' });
  } catch (error) {
    output = (error as { stdout: string }).stdout;
  }
  expect(output).toBe('');
}, 240_000);

describe('refuses an item that would not be complete', () => {
  const repo = copyRepo();
  afterAll(repo.delete);
  const { id } = designPackages()[0]!;
  const file = `packages/design-${id}/src/select.css`;
  const original = repo.read(file);
  const inScope = (body: string): string =>
    `@layer components { @scope ([data-design='${id}']) to (:scope [data-design]) { ${body} } }`;

  test.each([
    [
      'a variable of another component',
      `[data-slot='select'] { --_borrowed: 1px }`,
      `[data-slot='button'] { gap: var(--_borrowed) }`,
      'button.css uses --_borrowed, which only select.css defines',
    ],
    [
      'a rule in the file of another component',
      `[data-slot='button'] { gap: 0 }`,
      '',
      'is only about other components',
    ],
  ])('%s', async (_, inSelect, inButton, message) => {
    const button = `packages/design-${id}/src/button.css`;
    const before = repo.read(button);
    repo.write(file, `${original}\n${inScope(inSelect)}\n`);
    if (inButton) repo.write(button, `${before}\n${inScope(inButton)}\n`);
    const { code, output } = await repo.run('node', ['tools/registry/src/build.ts']);
    repo.write(button, before);
    expect(code).toBe(1);
    expect(output).toContain(message);
  });
});
