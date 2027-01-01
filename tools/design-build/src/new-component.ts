import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { designPackages, kitDir, root, uiDir } from './paths.ts';

/**
 * `pnpm gen:component <name> [entry]`: every file of a new component, in ui, in all designs, in the kit and in the tests. The
 * styles are empty on purpose, so `pnpm check` fails in each design until somebody has given it a look.
 *
 * `entry` is for a component that needs a package or much code of its own: `table` puts it in `@helico-tech/ui/table`, which
 * is `src/table.ts`, and an app that does not import that gets nothing of it.
 */

export interface PlannedFile {
  file: string;
  content: string;
}

const camel = (name: string): string => name.replaceAll(/-(\w)/g, (_, letter: string) => letter.toUpperCase());
const pascal = (name: string): string => camel(`-${name}`);

/** Adds a line to the lines that match, in order of name. */
function insertSorted(file: string, line: string, pattern: RegExp): string {
  const lines = readFileSync(file, 'utf8').split('\n');
  const similar = lines.flatMap((text, index) => (pattern.test(text) ? [index] : []));
  const next = similar.find((index) => lines[index]! > line);
  const last = similar.at(-1);
  if (last === undefined) throw new Error(`${path.relative(root, file)} has no line like ${line}`);
  lines.splice(next ?? last + 1, 0, line);
  return lines.join('\n');
}

/** The entries of `ui`, by what an app writes behind the name of the package. */
function readEntries(): Map<string, string> {
  const manifest = JSON.parse(readFileSync(path.join(uiDir, 'package.json'), 'utf8')) as {
    exports: Record<string, string | Record<string, string>>;
  };
  return new Map(
    Object.entries(manifest.exports).flatMap(([name, target]) => {
      const source = typeof target === 'string' ? undefined : target['@helico-tech/source'];
      return source?.endsWith('.ts') ? [[name.replace(/^\.\/?/, ''), path.join(uiDir, source)] as const] : [];
    }),
  );
}

/** What the generator writes. Throws when the name is wrong or in use, or when `package.json` does not have the entry. */
export function planComponent(name: string, entry = ''): PlannedFile[] {
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name)) {
    throw new Error(`"${name}" must be in kebab-case, for example "progress-bar".`);
  }
  const folder = path.join(uiDir, 'src', name);
  const Component = pascal(name);
  const entries = readEntries();
  const uiIndex = entries.get(entry);
  if (!uiIndex) throw new Error(`"./${entry}" is not in "exports" of packages/ui/package.json.`);
  const from = entry ? `@helico-tech/ui/${entry}` : '@helico-tech/ui';
  // `./list` beside `list.ts` would be that file, and not the folder.
  const line = `export * from './${name}${entries.has(name) ? '/index' : ''}';`;

  const created: PlannedFile[] = [
    {
      file: path.join(folder, `${name}.spec.ts`),
      content: `export const ${camel(name)}Spec = {
  name: '${name}',
  slots: ['${name}'],
  axes: {},
  states: [],
} as const;
`,
    },
    {
      file: path.join(folder, `${name}.tsx`),
      content: `import type * as React from 'react';

export type ${Component}Props = React.ComponentProps<'div'>;

/** Say what it is for, and which component to use when it is not the right one. */
export function ${Component}(props: ${Component}Props): React.ReactElement {
  return <div {...props} data-slot="${name}" />;
}
`,
    },
    { file: path.join(folder, 'index.ts'), content: `export * from './${name}';\n` },
    {
      file: path.join(kitDir, `${name}.tsx`),
      content: `import { ${Component} } from '${from}';
import { Panel } from '../../kit/matrix';

export default function ${Component}Kit(): React.ReactElement {
  return (
    <Panel title="${Component}">
      <${Component}>Show every slot, variant and state here.</${Component}>
    </Panel>
  );
}
`,
    },
    {
      file: path.join(root, 'tests/components', `${name}.test.tsx`),
      content: `import { ${Component} } from '${from}';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn } from '../support/render';

describe.each(designs)('${Component} in $id', (design) => {
  test('shows its content', async () => {
    const screen = await renderIn(design, <${Component}>Content</${Component}>);
    await expect.element(screen.getByText('Content')).toBeVisible();
  });
});
`,
    },
    ...designPackages().map(({ id, dir }) => ({
      file: path.join(dir, 'src', `${name}.css`),
      content: `@layer theme, base, components, utilities;

@layer components {
  @scope ([data-design='${id}']) to (:scope [data-design]) {
    [data-slot='${name}'] {
    }
  }
}
`,
    })),
  ];
  const existing = created.find(({ file }) => existsSync(file));
  if (existing) throw new Error(`${path.relative(root, existing.file)} exists already.`);

  return [
    ...created,
    {
      file: uiIndex,
      content: existsSync(uiIndex) ? insertSorted(uiIndex, line, /^export \* from '\.\//) : `${line}\n`,
    },
    ...designPackages().map(({ dir }) => {
      const styles = path.join(dir, 'src/styles.css');
      // The tokens stay first, and after them the ground in a design that starts with it.
      return {
        file: styles,
        content: insertSorted(styles, `@import './${name}.css';`, /^@import '\.\/(?!tokens\.gen|design-root)/),
      };
    }),
  ];
}

if (import.meta.main) {
  const [name, entry, ...rest] = process.argv.slice(2);
  if (!name || rest.length > 0) {
    console.error('Usage: pnpm gen:component <name> [entry], for example "progress-bar" or "data-table table"');
    process.exit(1);
  }
  let files: PlannedFile[];
  try {
    files = planComponent(name, entry);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
  for (const { file, content } of files) {
    const verb = existsSync(file) ? 'changed' : 'created';
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
    console.log(`${verb}  ${path.relative(root, file)}`);
  }
  execFileSync(process.execPath, [path.join(import.meta.dirname, 'gen.ts')], { stdio: 'inherit' });
  console.log(`
Next:
  1. Write the component, and list its slots, axes and states in ${name}.spec.ts. Then run "pnpm gen".
  2. Give it a look in every packages/design-*/src/${name}.css until "pnpm check" passes.
  3. Show every slot, variant and state in the kit page, and test what it does with the keyboard.
AGENTS.md has the rules.`);
}
