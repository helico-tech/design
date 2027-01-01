import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { looksAtAllRows } from './check-designs.ts';
import { rawColorInCode, rawColorInCss } from './colors.ts';
import { flatten, parseCss } from './css-parse.ts';
import { kitDir, pagesDir, root } from './paths.ts';
import type { ComponentSpec } from './specs.ts';

/** Files that git has or would add, so that build output and private captures are left out. */
export function repoFiles(...folders: string[]): string[] {
  const output = execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...folders],
    {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    },
  );
  return output.split('\0').filter((file) => file && existsSync(path.join(root, file)));
}

const read = (file: string): string => readFileSync(path.join(root, file), 'utf8');
const isCode = (file: string): boolean => /\.tsx?$/.test(file);
const withoutComments = (source: string): string => source.replaceAll(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*/g, '');

/** Properties that decide how something looks. `inherit`, `none` and `0` only remove what the browser adds. */
const visualProperty =
  /^(?:color$|background(?!-clip)|border(?!-collapse|-spacing)|outline|box-shadow|text-shadow|font|letter-spacing|line-height|opacity|filter|backdrop-filter|transition|accent-color|caret-color|fill|stroke|text-transform|text-decoration)/;
/** The same in a `style` of React. */
const visualStyle =
  /\bstyle['"]?\s*[:=]\s*\{[^}]*?\b(color|font\w*|background\w*|border\w*|\w+Shadow|lineHeight|letterSpacing|outline\w*|opacity|filter|transition|padding\w*)['"]?\s*:/;
/** Distances belong to the designs too. -1px hides an element from the eye, as in the visually hidden texts. */
const fixedDistance = /^(?:padding|gap|row-gap|column-gap|margin)/;
const neutralValue = /^(?:inherit|none|0|initial|unset)$/;
/** The one look in `ui`: Firefox does not paint `::placeholder` in `@scope`, so a design can only set the token. */
const placeholderLook = new Set(['color: var(--ui-color-text-placeholder)', 'opacity: 1']);

/** Every slot may have these. `base-ui-portal` is how Base UI finds its own portals. */
const commonAttributes = ['slot', 'look', 'visually-hidden', 'base-ui-portal'];
const attributeNames = ({ axes, states, attributes }: ComponentSpec): string[] => [
  ...Object.keys(axes),
  ...states,
  ...Object.keys(attributes ?? {}),
];

/** `ui` decides what a component does. How it looks belongs to the designs. */
export function checkUi(designIds: readonly string[], specs: readonly ComponentSpec[]): string[] {
  const problems: string[] = [];
  const files = repoFiles('packages/ui/src');
  const allowedCss = new Set(['packages/ui/src/structure.css', 'packages/ui/src/tailwind.css']);
  const designId = new RegExp(`['"\`](?:${designIds.join('|')})['"\`]`);
  const slotsInCode = new Set<string>();
  const specFolders = new Map<string, ComponentSpec[]>();
  for (const spec of specs) {
    const file = files.find((name) => name.endsWith(`/${spec.name}.spec.ts`));
    if (file) specFolders.set(path.dirname(file), [...(specFolders.get(path.dirname(file)) ?? []), spec]);
  }

  const slotNames = new Set(specs.flatMap((spec) => spec.slots));
  for (const file of files) {
    const source = read(file);
    if (file.endsWith('.css') && !allowedCss.has(file)) problems.push(`${file}: ui has no component CSS`);
    if (!isCode(file)) continue;
    const code = withoutComments(source);
    if (/\.css['"]/.test(code)) problems.push(`${file}: imports CSS`);
    if (/className=["'{`](?!\{?className\b)|\bclassName['"]?\s*:\s*["'`]/.test(code)) {
      problems.push(`${file}: sets a class. Use a data-slot`);
    }
    const look = visualStyle.exec(code);
    if (look) problems.push(`${file}: sets "${look[1] ?? ''}", which is about looks and belongs in the designs`);
    if (/\bdesign\.(?:id|name)\s*(?:\.|\?\.|\[|[!=]==?\s*['"`])/.test(code)) {
      problems.push(`${file}: decides by the name of the design. Use an option of DesignOptions`);
    }
    if (designId.test(code)) problems.push(`${file}: names a design. Use an option of DesignOptions`);
    if (/--(?!ui-)[a-z]+-/.test(code)) problems.push(`${file}: reads a variable that is not a public token`);
    const color = rawColorInCode(source);
    if (color) problems.push(`${file}: has the raw colour ${color}`);
    if (file.endsWith('.spec.ts')) continue;
    for (const [, slot = ''] of code.matchAll(/(?:data-slot['"]?|\bslot)\s*[=:]\s*\{?['"]([\w-]+)['"]/g))
      slotsInCode.add(slot);
    const own = specFolders.get(path.dirname(file)) ?? specs;
    const known = new Set([...commonAttributes, ...own.flatMap(attributeNames)]);
    // The files of a `DataTable` have names that start with `data-` too.
    const withoutPaths = code.replaceAll(/\bfrom ['"][^'"]*['"]/g, '');
    for (const attribute of new Set(
      Array.from(withoutPaths.matchAll(/\bdata-([a-z][a-z-]*)/g), ([, name = '']) => name),
    )) {
      if (!known.has(attribute) && !slotNames.has(`data-${attribute}`)) {
        problems.push(
          `${file}: data-${attribute} is in no *.spec.ts of this folder. Designs must know what they can use`,
        );
      }
    }
  }

  const slotsInSpecs = new Set(specs.flatMap((spec) => spec.slots));
  for (const slot of slotsInCode) {
    if (!slotsInSpecs.has(slot)) problems.push(`packages/ui/src: the slot "${slot}" is in no *.spec.ts`);
  }
  for (const slot of slotsInSpecs) {
    if (!slotsInCode.has(slot)) problems.push(`packages/ui/src: a *.spec.ts names "${slot}", which no component has`);
  }

  const structure = 'packages/ui/src/structure.css';
  for (const { selectors, declarations, atRules, line: start } of flatten(parseCss(read(structure)).rules)) {
    if (atRules.some((rule) => rule.startsWith('@keyframes'))) continue;
    const wide = selectors.find((selector) => looksAtAllRows(selector));
    if (wide)
      problems.push(`${structure}:${start}: "${wide}" makes Chromium look at every row of a table when one comes`);
    const isPlaceholder = selectors.every((selector) => selector.endsWith('::placeholder'));
    for (const { property, value, line } of declarations) {
      if (isPlaceholder && placeholderLook.has(`${property}: ${value}`)) continue;
      const color = rawColorInCss(value);
      if (color) problems.push(`${structure}:${line}: has the raw colour ${color}`);
      if (visualProperty.test(property) && !neutralValue.test(value)) {
        problems.push(`${structure}:${line}: "${property}: ${value}" is about looks and belongs in the designs`);
      }
      if (fixedDistance.test(property) && value !== '-1px' && /[1-9]\d*(?:px|rem)/.test(value)) {
        problems.push(`${structure}:${line}: "${property}: ${value}" is a fixed distance and belongs in the designs`);
      }
    }
  }
  return problems;
}

/** A page is written once. Whatever a page would decide about looks is missing from a component. */
export function checkPages(designIds: readonly string[], specs: readonly ComponentSpec[]): string[] {
  const problems: string[] = [];
  const pages = path.relative(root, pagesDir);
  const designName = new RegExp(`(?:${designIds.join('|')})`, 'i');
  for (const file of repoFiles(pages)) {
    if (!isCode(file)) {
      problems.push(`${file}: a page is TypeScript only`);
      continue;
    }
    const source = read(file);
    const code = withoutComments(source);
    const report = (problem: string): void => void problems.push(`${file}: ${problem}`);
    if (/\.css['"]/.test(code)) report('imports CSS');
    if (/\bclassName\b/.test(code)) report('has a className');
    if (/\bstyle['"]?\s*[:=]/.test(code)) report('has a style');
    if (designName.test(code)) report('names a design');
    if (/\bdata-design\b|\.design\b|\bdataset\b|\bdocumentElement\b/.test(code)) report('reads which design is open');
    const color = rawColorInCode(source);
    if (color) report(`has the raw colour ${color}`);
  }
  for (const { name } of specs) {
    if (!existsSync(path.join(kitDir, `${name}.tsx`))) {
      problems.push(`${path.relative(root, kitDir)}/${name}.tsx is missing: every component has a kit page`);
    }
  }
  return problems;
}

/** Names of companies whose work inspired a design, and things that we have no licence for. */
const forbiddenText: readonly (readonly [RegExp, string])[] = [
  [/cloudflare|\bkumo\b|\bworkers\b/i, 'a name from the research, not ours to use'],
  // Not `linear`, which is a word of CSS.
  [/\bLinear\b(?!-)|\bLINEAR\b|\blinear\.app\b/, 'a name from the research, not ours to use'],
  // SF Symbols and the Apple logo are characters in the private use areas of Unicode.
  [/[\uE000-\uF8FF\u{F0000}-\u{10FFFD}]|\bF8FF\b/iu, 'a symbol from a system font, which has no licence for the web'],
  [/liquid.?glass|feDisplacementMap|\bglass\b/i, 'the owner decided against it'],
];
const forbiddenFile = /\.(?:woff2?|ttf|otf|ttc|eot|dfont|icns|car|png|jpe?g|gif|webp|avif|heic|tiff?|mp4|mov)$/i;

export function checkForbidden(): string[] {
  const problems: string[] = [];
  for (const file of repoFiles('packages', 'apps')) {
    if (forbiddenFile.test(file)) {
      problems.push(`${file}: no fonts or pictures in packages and showcase. Install a font package, or draw an SVG`);
      continue;
    }
    if (file.endsWith('CHANGELOG.md')) continue;
    for (const [index, line] of read(file).split('\n').entries()) {
      for (const [pattern, reason] of forbiddenText) {
        const found = pattern.exec(line);
        if (found) problems.push(`${file}:${index + 1}: "${found[0]}", ${reason}`);
      }
    }
  }
  return problems;
}
