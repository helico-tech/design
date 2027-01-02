import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { type CssFile, flatten, parseCss } from '../../design-build/src/css-parse.ts';
import { fence } from '../../design-build/src/fence.ts';
import { type DesignPackage, designPackages, uiDir } from '../../design-build/src/paths.ts';
import { type ComponentSpec, loadSpecs } from '../../design-build/src/specs.ts';
import { closure, copyName, copyText } from './sources.ts';

/**
 * Registry items for `shadcn add`: for each design one item per component, such as `cupertino-button`, and one with only
 * the design, `cupertino`. An app copies them and needs no access to this repo.
 *
 * Every item has all files that it needs, also the ones that other items have, and no `registryDependencies`. The CLI
 * skips a file that is there already, and refs are not passed on to dependencies: `...#v1` would mix versions.
 */

export interface RegistryFile {
  path: string;
  /** Copied as it is. The CLI would rewrite the code of the other types, and ask for a Tailwind configuration. */
  type: 'registry:file';
  /** Below `src` if the app has that folder. */
  target: string;
  content: string;
}

export interface RegistryItem {
  $schema: string;
  name: string;
  type: 'registry:item';
  title: string;
  description: string;
  dependencies: string[];
  /** The types of packages that come without them. */
  devDependencies?: string[];
  files: RegistryFile[];
  /** Imports for the main CSS file of an app that has a `components.json`. */
  css: Record<string, object>;
  /** The CLI prints this. */
  docs: string;
}

/** Everything lands in one folder of its own, so that it never meets a `button.tsx` of the app. */
const folder = 'helico';
const uiSrc = path.join(uiDir, 'src');
const structureCss = path.join(uiSrc, 'structure.css');
const tokensCss = 'tokens.gen.css';

const pascal = (name: string): string => name.replaceAll(/(?:^|-)(\w)/g, (_, letter: string) => letter.toUpperCase());

interface Stylesheet {
  file: string;
  name: string;
  source: string;
  css: CssFile;
}

function readStylesheet(file: string): Stylesheet {
  const source = readFileSync(file, 'utf8');
  return { file, name: path.basename(file), source, css: parseCss(source) };
}

const slotsIn = (selector: string): string[] =>
  [...selector.matchAll(/\[data-slot=['"]?([\w-]+)['"]?\]/g)].map(([, slot = '']) => slot);

const attributesIn = (files: readonly string[]): string[] => [
  ...new Set(files.flatMap((file) => readFileSync(file, 'utf8').match(/\bdata-[a-z-]+/g) ?? [])),
];

/** What a stylesheet would miss without the files that the item leaves out. */
function findGaps(
  included: readonly Stylesheet[],
  left: readonly Stylesheet[],
  slots: ReadonlySet<string>,
  foreignAttributes: readonly string[],
): string[] {
  const problems: string[] = [];
  const names = (sheets: readonly Stylesheet[], pattern: RegExp): Map<string, string> =>
    new Map(sheets.flatMap(({ name, source }) => [...source.matchAll(pattern)].map(([, found = '']) => [found, name])));
  const variable = /(?<![\w-])(--[\w-]+)\s*:/g;
  const keyframes = /@keyframes\s+([\w-]+)/g;
  const here = new Set([...names(included, variable).keys(), ...names(included, keyframes).keys()]);
  const elsewhere = new Map([...names(left, variable), ...names(left, keyframes)]);

  for (const { name, source } of included) {
    const used = [
      ...[...source.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)].map(([, found = '']) => found),
      ...[...source.matchAll(/animation(?:-name)?:([^;}]+)/g)].flatMap(
        ([, value = '']) => value.match(/[\w-]+/g) ?? [],
      ),
    ];
    for (const found of new Set(used)) {
      const owner = elsewhere.get(found);
      if (owner && !here.has(found)) problems.push(`${name} uses ${found}, which only ${owner} defines`);
    }
  }
  for (const { name, css } of left) {
    for (const { selectors, declarations, line } of flatten(css.rules)) {
      if (declarations.length === 0) continue;
      const selector = selectors.find((text) => {
        const found = slotsIn(text);
        return (
          found.length > 0 &&
          found.every((slot) => slots.has(slot)) &&
          !foreignAttributes.some((attribute) => text.includes(`[${attribute}`))
        );
      });
      if (selector)
        problems.push(`${name}:${line} is only about other components (${selector}). Move it to their file`);
    }
  }
  return [...new Set(problems)];
}

/** The first sentence of the comment above the component. */
function describeComponent(name: string): string {
  const file = path.join(uiSrc, name, `${name}.tsx`);
  const code = readFileSync(file, 'utf8');
  const commentOf = (component: string): string | undefined =>
    new RegExp(`/\\*\\*((?:(?!\\*/)[\\s\\S])*)\\*/\\nexport function ${component}\\b`).exec(code)?.[1];
  // A folder that is shared inside the library may have only parts, such as `LayerArrow`.
  const comment = commentOf(pascal(name)) ?? commentOf(`${pascal(name)}\\w+`);
  const text = comment?.replaceAll(/\n?\s*\*\s?/g, ' ').trim();
  const sentence = text && /^.*?[.:](?=\s|$)/.exec(text)?.[0];
  if (!sentence) throw new Error(`${name}.tsx needs a comment above ${pascal(name)} that says what it is for.`);
  return sentence.replace(/:$/, '.');
}

function buildDesign({ id, dir }: DesignPackage, specs: readonly ComponentSpec[]): RegistryItem[] {
  const designSrc = path.join(dir, 'src');
  const placeOf = (file: string): string => {
    const inUi = path.relative(uiSrc, file);
    if (!inUi.startsWith('..')) return copyName(`${folder}/ui/${inUi}`);
    const name = path.relative(designSrc, file);
    if (name.startsWith('..')) throw new Error(`${file} is not in ui and not in design-${id}.`);
    return `${folder}/${id}/${name === tokensCss ? 'tokens.css' : name}`;
  };

  const fileOfSpec = new Map(
    readdirSync(uiSrc, { recursive: true, encoding: 'utf8' })
      .filter((name) => name.endsWith('.spec.ts'))
      .map((name) => {
        const contract = path.join(uiSrc, name);
        const code = contract.replace(/\.spec\.ts$/, '.tsx');
        return [path.basename(name, '.spec.ts'), { contract, code: existsSync(code) ? code : undefined }] as const;
      }),
  );
  const components = readdirSync(uiSrc)
    .filter((name) => existsSync(path.join(uiSrc, name, `${name}.spec.ts`)))
    .toSorted();
  const allAttributes = attributesIn(
    closure(components.map((name) => path.join(uiSrc, name, 'index.ts'))).map(({ file }) => file),
  );

  // The order of `styles.css` is the order in which the design was made and tested.
  const imported = [...readFileSync(path.join(designSrc, 'styles.css'), 'utf8').matchAll(/^@import '\.\/([^']+)'/gm)];
  const designSheets = imported.map(([, name = '']) => readStylesheet(path.join(designSrc, name)));
  const structure = readStylesheet(structureCss);
  const { dependencies, devDependencies, peerDependencies } = JSON.parse(
    readFileSync(path.join(uiDir, 'package.json'), 'utf8'),
  ) as Record<'dependencies' | 'devDependencies' | 'peerDependencies', Record<string, string>>;
  // An app that gets React components has React.
  const versions = { ...peerDependencies, ...dependencies };
  const inEveryApp = new Set(['react', 'react-dom']);
  const base = [
    path.join(uiSrc, 'core/control-size.tsx'),
    path.join(uiSrc, 'design/index.ts'),
    path.join(designSrc, 'index.ts'),
  ];

  const buildItem = (component?: string): RegistryItem => {
    const name = component ? `${id}-${component}` : id;
    const modules = closure(component ? [...base, path.join(uiSrc, component, 'index.ts')] : base);
    const files = new Set(modules.map(({ file }) => file));

    // A module can share a contract without importing that component's implementation.
    // The provider specs have no matching component and go in every item.
    const ownSpecs = specs.filter((spec) => {
      const { contract, code } = fileOfSpec.get(spec.name)!;
      return !code || files.has(code) || files.has(contract);
    });
    const leftOut = new Set(specs.filter((spec) => !ownSpecs.includes(spec)).map((spec) => `${spec.name}.css`));
    const attributes = attributesIn([...files]);
    const sheets = [structure, ...designSheets.filter((sheet) => !leftOut.has(sheet.name))];
    const slots = new Set(ownSpecs.flatMap((spec) => spec.slots));
    const gaps = findGaps(
      sheets,
      designSheets.filter((sheet) => leftOut.has(sheet.name)),
      slots,
      // `[data-region='topBar']` is an app shell, also when its slot is not in the selector.
      allAttributes.filter((attribute) => !attributes.includes(attribute)),
    );
    for (const { file, slots: drawn } of modules) {
      for (const slot of drawn) {
        if (!slots.has(slot))
          gaps.push(`${path.relative(uiSrc, file)} draws data-slot="${slot}", which no included spec declares`);
      }
    }
    if (gaps.length > 0) throw new Error(`${name} would not be complete.\n${gaps.map((gap) => `  ${gap}`).join('\n')}`);

    const packages = [...new Set(modules.flatMap((module) => module.packages))].filter(
      (found) => !inEveryApp.has(found),
    );
    const types = packages.map((found) => `@types/${found}`).filter((found) => found in devDependencies);
    const cssImports = sheets.map(({ file }) => `@import "./components/${placeOf(file)}";`);
    const title = component ? `${pascal(component)}, ${pascal(id)}` : pascal(id);
    return {
      $schema: 'https://ui.shadcn.com/schema/registry-item.json',
      name,
      type: 'registry:item',
      title,
      description: component
        ? describeComponent(component)
        : `The design ${pascal(id)}: provider, tokens, icons and options.`,
      dependencies: packages.toSorted().map((found) => {
        const version = versions[found];
        if (!version) throw new Error(`packages/ui/package.json does not name ${found}.`);
        return `${found}@${version}`;
      }),
      ...(types.length > 0 ? { devDependencies: types.toSorted() } : {}),
      files: [
        ...modules.map(({ file }) => ({ file, content: copyText(file, placeOf) })),
        ...sheets.map(({ file, source }) => ({ file, content: fence(source) })),
      ].map(({ file, content }) => ({
        path: placeOf(file),
        type: 'registry:file',
        target: `components/${placeOf(file)}`,
        content,
      })),
      css: Object.fromEntries(cssImports.map((line) => [line.replace(/;$/, ''), {}])),
      docs: [
        `${title}: the main CSS file of the app needs these lines, before other rules and with the right path:`,
        ...cssImports,
        `Put <DesignProvider design={${id}} root> around the app. ${component ? `${pascal(component)}, ` : ''}DesignProvider and ${id} are in components/${folder}.`,
      ].join('\n'),
    };
  };

  return [buildItem(), ...components.map((component) => buildItem(component))];
}

export async function buildItems(): Promise<RegistryItem[]> {
  const specs = await loadSpecs();
  return designPackages().flatMap((design) => buildDesign(design, specs));
}
