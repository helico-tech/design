import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { root } from '@helico-tech/design-build/paths';
import { loadSpecs } from '@helico-tech/design-build/specs';
import { afterAll, expect, test } from 'vitest';
import { copyRepo } from '../fixtures/repo.ts';
import { thirdDesign, writeThirdDesign } from '../fixtures/third-design.ts';

const specs = await loadSpecs();
const repo = copyRepo();
afterAll(repo.delete);
writeThirdDesign(repo, specs);
const folder = `packages/design-${thirdDesign}`;

const fingerprint = (dir: string): string => {
  const hash = createHash('sha256');
  for (const name of readdirSync(dir, { recursive: true, encoding: 'utf8' }).toSorted()) {
    if (/\.\w+$/.test(name)) hash.update(name).update(readFileSync(path.join(dir, name)));
  }
  return hash.digest('hex');
};

test('a new folder is a new design: tokens, checks, types, bundle and registry need no other change', async () => {
  const passes = async (command: string, args: readonly string[], where?: string): Promise<string> => {
    const { code, output } = await repo.run(command, args, where);
    expect(code, `${command} ${args.join(' ')}\n${output}`).toBe(0);
    return output;
  };

  expect(await passes('node', ['tools/design-build/src/gen.ts'])).toContain(`wrote    ${folder}/src/tokens.gen.css`);
  const check = await passes('node', ['tools/design-build/src/check.ts']);
  expect(check).toContain(`ok      design-${thirdDesign}: styles all`);
  expect(check).toContain(`ok      contrast ${thirdDesign}:`);

  repo.write(
    'tsconfig.json',
    JSON.stringify({
      extends: './tsconfig.base.json',
      compilerOptions: {
        types: [],
        typeRoots: ['packages/ui/node_modules/@types'],
        paths: {
          '@helico-tech/ui': ['./packages/ui/src/index.ts'],
          react: ['./packages/ui/node_modules/@types/react'],
        },
      },
      include: [`${folder}/src`],
    }),
  );
  await passes('tsc', ['-p', 'tsconfig.json']);

  await passes('node', ['../../tools/design-build/src/css.ts', '.', 'styles.css', 'tokens.gen.css:tokens.css'], folder);
  // Without this line the order of the layers depends on the order of the imports in an app.
  expect(repo.read(`${folder}/dist/styles.css`)).toMatch(/^@layer theme, base, components, utilities;/);

  await passes('node', ['tools/registry/src/build.ts']);
  expect(repo.read(`tools/registry/dist/r/${thirdDesign}-button.json`)).toContain(
    `:where([data-design='${thirdDesign}']`,
  );

  for (const kept of ['packages/ui/src', 'apps/showcase/src', 'tools/design-build/src']) {
    expect(fingerprint(path.join(repo.dir, kept)), kept).toBe(fingerprint(path.join(root, kept)));
  }
  expect(repo.read('packages/ui/slots.json')).toBe(readFileSync(path.join(root, 'packages/ui/slots.json'), 'utf8'));
  // It makes, checks, types and bundles a whole design, which takes a minute on GitHub.
}, 240_000);

test('the check says what a new design still misses', async () => {
  const added = specs.find(({ name }) => name === 'button')!;
  repo.remove(`${folder}/src/button.css`);
  const { code, output } = await repo.run('node', ['tools/design-build/src/check.ts', thirdDesign]);
  expect(code).toBe(1);
  expect(output).toContain(`src/${added.name}.css is missing`);
  expect(output).toContain('src/styles.css imports button.css, which is not there');
});
