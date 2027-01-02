import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { root, uiDir } from '../../design-build/src/paths.ts';

/** The TypeScript files of a package as an app gets them: what they import, and their text with new names in it. */

const uiSrc = path.join(uiDir, 'src');
const uiName = '@helico-tech/ui';

export interface SourceModule {
  file: string;
  /** Files of this repo that it needs, as absolute paths. */
  imports: string[];
  /** Packages from npm that it needs, without a path inside them. */
  packages: string[];
  slots: string[];
}

const read = (file: string): string => readFileSync(file, 'utf8');
const withoutComments = (code: string): string => code.replaceAll(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*/g, '');
const packageOf = (specifier: string): string =>
  specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/');

function resolveRelative(from: string, specifier: string): string {
  const base = path.resolve(path.dirname(from), specifier);
  const found = [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')].find((file) => existsSync(file));
  if (!found) throw new Error(`${path.relative(root, from)} imports ${specifier}, which is not there.`);
  return found;
}

/** Which file of `ui` declares an exported name. A design imports from the package, and a copy has no package. */
function findExports(): Map<string, string> {
  const owners = new Map<string, string>();
  for (const name of readdirSync(uiSrc, { recursive: true, encoding: 'utf8' })) {
    if (!/\.tsx?$/.test(name)) continue;
    const file = path.join(uiSrc, name);
    for (const [, exported = ''] of read(file).matchAll(/^export (?:const|function|class|type|interface) (\w+)/gm)) {
      const other = owners.get(exported);
      if (other) throw new Error(`"${exported}" is exported by ${path.relative(root, other)} and by ${name}.`);
      owners.set(exported, file);
    }
  }
  return owners;
}

let exportOwners: Map<string, string> | undefined;
function ownerOf(name: string, usedIn: string): string {
  exportOwners ??= findExports();
  const file = exportOwners.get(name);
  if (!file) throw new Error(`${path.relative(root, usedIn)} imports "${name}", which no file of ui declares.`);
  return file;
}

const uiImport = new RegExp(`import (type )?\\{([^}]*)\\} from '${uiName}';`, 'g');
const listed = (names: string): string[] =>
  names
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
const bareName = (specifier: string): string => specifier.replace(/^type /, '').split(' as ')[0]!;

export function readModule(file: string): SourceModule {
  const code = withoutComments(read(file));
  const imports = new Set<string>();
  const packages = new Set<string>();
  for (const [, names = ''] of [...code.matchAll(uiImport)].map(([, , found]) => ['', found])) {
    for (const name of listed(names)) imports.add(ownerOf(bareName(name), file));
  }
  for (const [, specifier = ''] of code
    .replaceAll(uiImport, '')
    .matchAll(/(?<!['\w])(?:from|import)\s*\(?\s*'([^']+)'/g)) {
    if (specifier.startsWith('.')) imports.add(resolveRelative(file, specifier));
    else if (specifier.startsWith(uiName)) {
      throw new Error(
        `${path.relative(root, file)}: write "import { ... } from '${uiName}'", so that a copy can work.`,
      );
    } else packages.add(packageOf(specifier));
  }
  // Only literal JSX attributes and object properties, not selectors or computed slot names.
  const slots = new Set<string>();
  for (const pattern of [
    /\sdata-slot\s*=\s*(?:["']([\w-]+)["']|\{\s*["'`]([\w-]+)["'`](?:\s+satisfies\b[^}]+)?\s*\})/g,
    /["']data-slot["']\s*:\s*["']([\w-]+)["']\s*(?=[,}])/g,
  ]) {
    for (const [, direct, wrapped] of code.matchAll(pattern)) slots.add((direct ?? wrapped)!);
  }
  return { file, imports: [...imports], packages: [...packages], slots: [...slots] };
}

/** Everything that the entry files need, themselves included. */
export function closure(entries: readonly string[]): SourceModule[] {
  const found = new Map<string, SourceModule>();
  const queue = [...entries];
  for (let file = queue.pop(); file; file = queue.pop()) {
    if (found.has(file)) continue;
    const module = readModule(file);
    found.set(file, module);
    queue.push(...module.imports);
  }
  return [...found.values()].toSorted((a, b) => a.file.localeCompare(b.file, 'en'));
}

/** Test runners of an app would take `button.spec.ts` for a test without tests, and fail. */
export const copyName = (name: string): string => name.replace(/\.spec\.ts$/, '.contract.ts');

/** The text of each section of THIRD_PARTY_NOTICES.md whose name is in the code. Their licences go where the code goes. */
function noticesFor(code: string, file: string): string {
  if (!code.includes('THIRD_PARTY_NOTICES.md')) return '';
  const sections = read(path.join(root, 'THIRD_PARTY_NOTICES.md')).split(/^## /m).slice(1);
  const notices = sections.flatMap((section) => {
    const name = section.slice(0, section.indexOf('\n'));
    const [, text] = /```\n([\s\S]*?)```/.exec(section) ?? [];
    return text && code.includes(name) ? [`${name}\n\n${text.trim()}`] : [];
  });
  if (notices.length === 0) throw new Error(`${path.relative(root, file)} names no section of THIRD_PARTY_NOTICES.md.`);
  return `/*!\n${notices
    .join('\n\n')
    .split('\n')
    .map((line) => ` * ${line}`.trimEnd())
    .join('\n')}\n */\n`;
}

/** The text of a file in its new place. `placeOf` gives the place of every file, from the folder of the copy. */
export function copyText(file: string, placeOf: (file: string) => string): string {
  const source = read(file);
  const from = path.posix.dirname(placeOf(file));
  const specifierOf = (target: string): string => {
    const relative = path.posix.relative(from, placeOf(target)).replace(/\.tsx?$/, '');
    return relative.startsWith('.') ? relative : `./${relative}`;
  };
  const code = source
    .replaceAll(/(\bfrom ')(\.[^']+)\.spec'/g, "$1$2.contract'")
    .replaceAll(uiImport, (_, typeOnly: string | undefined, names: string) => {
      const byFile = new Map<string, string[]>();
      for (const name of listed(names)) {
        const owner = ownerOf(bareName(name), file);
        byFile.set(owner, [...(byFile.get(owner) ?? []), name]);
      }
      return [...byFile]
        .map(([owner, specifiers]) => {
          const types = Boolean(typeOnly) || specifiers.every((name) => name.startsWith('type '));
          const list = types ? specifiers.map((name) => name.replace(/^type /, '')) : specifiers;
          return `import ${types ? 'type ' : ''}{ ${list.join(', ')} } from '${specifierOf(owner)}';`;
        })
        .join('\n');
    })
    .replaceAll(/`@helico-tech\/design-[\w-]+\/styles\.css`/g, 'the CSS files in this folder')
    .replaceAll('see THIRD_PARTY_NOTICES.md', 'see the top of this file');
  return noticesFor(source, file) + code;
}
