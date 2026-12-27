import path from 'node:path';
import { planComponent } from '@helico-tech/design-build/new-component';
import { designPackages, root } from '@helico-tech/design-build/paths';
import { expect, test } from 'vitest';

test('plans every file of a component, in every design', () => {
  const files = new Map(planComponent('progress-bar').map(({ file, content }) => [path.relative(root, file), content]));
  expect([...files.keys()]).toEqual(
    expect.arrayContaining([
      'packages/ui/src/progress-bar/progress-bar.spec.ts',
      'packages/ui/src/progress-bar/progress-bar.tsx',
      'apps/showcase/src/pages/kit/progress-bar.tsx',
      'tests/components/progress-bar.test.tsx',
      ...designPackages().map(({ id }) => `packages/design-${id}/src/progress-bar.css`),
    ]),
  );
  expect(files.get('packages/ui/src/progress-bar/progress-bar.tsx')).toContain('export function ProgressBar(');
  const index = files.get('packages/ui/src/index.ts')?.split('\n') ?? [];
  const names = index.flatMap((line) => /^export \* from '(.*)'/.exec(line)?.[1] ?? []);
  expect(names).toContain('./progress-bar');
  expect(names).toEqual(names.toSorted());
  for (const { id } of designPackages()) {
    expect(files.get(`packages/design-${id}/src/progress-bar.css`)).toContain(`@scope ([data-design='${id}'])`);
    expect(files.get(`packages/design-${id}/src/styles.css`)).toContain("@import './progress-bar.css';");
  }
});

test('puts a component in an entry of its own', () => {
  const files = new Map(
    planComponent('progress-bar', 'table').map(({ file, content }) => [path.relative(root, file), content]),
  );
  expect(files.has('packages/ui/src/index.ts')).toBe(false);
  expect(files.get('packages/ui/src/table.ts')).toContain("export * from './progress-bar';");
  for (const file of ['apps/showcase/src/pages/kit/progress-bar.tsx', 'tests/components/progress-bar.test.tsx']) {
    expect(files.get(file)).toContain("import { ProgressBar } from '@helico-tech/ui/table';");
  }
  expect(() => planComponent('progress-bar', 'tables')).toThrow('"./tables" is not in "exports"');
});

test.each(['ProgressBar', 'progress_bar', '../button', ''])('refuses the name "%s"', (name) => {
  expect(() => planComponent(name)).toThrow('kebab-case');
});

test('does not write over a component', () => {
  expect(() => planComponent('button')).toThrow('exists already');
});

test('puts a component in the entry that was asked for', () => {
  const files = new Map(
    planComponent('radar-chart', 'chart').map(({ file, content }) => [path.relative(root, file), content]),
  );
  expect(files.get('packages/ui/src/chart.ts')).toContain("export * from './radar-chart';");
  expect(files.has('packages/ui/src/index.ts')).toBe(false);
  expect(files.get('apps/showcase/src/pages/kit/radar-chart.tsx')).toContain("from '@helico-tech/ui/chart'");
  expect(files.get('tests/components/radar-chart.test.tsx')).toContain("from '@helico-tech/ui/chart'");
  expect(() => planComponent('radar-chart', 'charts')).toThrow('no entry');
});
