import { splitList } from './css-parse.ts';

/**
 * A design is written in `@scope ([data-design='x']) to (:scope [data-design])`, so that designs can be inside each other.
 * Browsers read that in a slow way: for each rule and each element they first look for the scope, and only then whether the
 * rule is about the element. In WebKit a list of 200 options took 4 times as long to open, and a large table would be worse.
 *
 * This writes the same thing as selectors, with the fence behind the slot. Nearly every rule then stops at the slot:
 *
 *     :where(…in design x…):where(…and in no other design in there…) {
 *       [data-slot='button']& { … }
 *     }
 *
 * `:where()` adds no weight, so a rule wins from the same rules as before. Two things are less exact than `@scope`. Designs
 * that take turns inside each other can go five deep (a, b, a, b, a), and not six. And in a rule for a button in a toolbar,
 * the toolbar can have a design in it with a toolbar of its own, but not once more in that one.
 */

const scopeRule = /^@scope \(\[data-design=(['"]?)([\w-]+)\1\]\) to \(:scope \[data-design\]\)$/;
const groups = /^@(?:media|container|supports|layer|starting-style)\b/;

/** Where a string, comment or block that starts at `index` ends. */
function endOf(source: string, index: number): number {
  const first = source[index]!;
  if (first === '/' && source[index + 1] === '*') return source.indexOf('*/', index + 2) + 2;
  if (first === '"' || first === "'") {
    let end = index + 1;
    while (source[end] !== first) end += source[end] === '\\' ? 2 : 1;
    return end + 1;
  }
  if (first !== '{') return index + 1;
  let end = index + 1;
  while (end < source.length && source[end] !== '}') end = endOf(source, end);
  return end + 1;
}

/** Splits a selector into its compounds, each with the combinator in front of it. */
function compounds(selector: string): string[] {
  const parts = [''];
  let depth = 0;
  for (const character of selector
    .trim()
    .replaceAll(/\s+/g, ' ')
    .replaceAll(/ ?([>+~]) ?/g, '$1')) {
    if ('(['.includes(character)) depth += 1;
    if (')]'.includes(character)) depth -= 1;
    if (depth === 0 && /[\s>+~]/.test(character)) parts.push(character);
    else parts[parts.length - 1] += character;
  }
  return parts;
}

/** Adds no weight, and is quick: most elements of a page are not the element of a design. */
const notDesign = ':where(:not([data-design]))';

/**
 * In `design`, and in no other one inside it. Two designs can take turns, so this looks at one turn, at the next one, and at
 * everything after that.
 */
function nearest(design: string): string {
  const once = `${design} [data-design]:not(${design})`;
  const twice = `${once} ${once}`;
  return `:where(:not(${once} *),${once} ${design} :not(${twice} *),${twice} ${design} *)`;
}

/** Between `part` and the element is no design. The part may be there again in that design. */
const together = (part: string): string => `:where(:not(${part} [data-design] *),${part} [data-design] ${part} *)`;

/** What a plain rule is about: an element in the design, but not the element of the design itself. */
const fenceOf = (root: string): string => `:where(${root} :not([data-design]))${nearest(root)}`;

/** The rules of `@scope`: all of the selector is inside one and the same design, except for a `:scope` in front. */
function fenceSelector(selector: string, root: string, nested: boolean): string {
  const parts = compounds(selector);
  const isScope = /^(?::is\()?:scope\b/.test(parts[0]!) || (!nested && parts[0] === '&');
  if (!nested && parts.some((part, index) => part.includes('&') && !(index === 0 && isScope)))
    throw new Error(`"${selector}": outside a rule, "&" can only stand in front`);
  if (parts.some((part, index) => part.includes(':scope') && !(index === 0 && isScope)))
    throw new Error(`"${selector}": only the first part of a selector can be the design itself`);
  if (nested && !parts.some((part) => part.includes('&'))) {
    if (isScope) throw new Error(`"${selector}": inside another rule it needs a "&"`);
    if (/^[>+~]/.test(parts[1] ?? '') && parts[0] === '') parts[0] = '&';
    else parts.splice(0, 1, '&', ` ${parts[0]!}`);
  }

  const last = parts.length - 1;
  const written = parts.map((part) => {
    const own = part.replaceAll(':scope', root);
    return nested ? own : own.replaceAll('&', `:where(${root})`);
  });
  // Without a `&`, a rule in the block would be about what is inside `&`.
  if (isScope && last === 0) return `${written[0]!}:where(&,${root})`;

  // `&` is the fence around the whole block, but inside another rule it is that rule.
  const [, compound = '', pseudoElement = ''] =
    // lightningcss writes `:before` with one colon, as in old CSS.
    /^(.*?)(::.*|:(?:before|after|first-line|first-letter)\b.*)?$/s.exec(written[last]!)!;
  let fence = '';
  if (!nested) fence = '&';
  else if (!compound.includes('&')) fence = notDesign;
  if (isScope) fence = `${nearest(written[0]!)}${fence}`;
  // A `&` can also have something in front that is outside the design.
  const first = nested ? parts.findIndex((part) => part.includes('&')) : Number(isScope);
  if (parts.slice(first + 1).some((part) => /^\s/.test(part)))
    fence = `${together(written[first]!.replace(/^[\s>+~]/, ''))}${fence}`;

  const before = written
    .slice(0, last)
    .map((part, index) => (index < first || (nested && index === first) ? part : `${part}${notDesign}`));
  return `${before.join('')}${compound}${fence}${pseudoElement}`;
}

function fenceRules(source: string, root: string | null, nested: boolean, keyframes: string[] = []): string {
  let output = '';
  let start = 0;
  let index = 0;
  while (index < source.length) {
    const character = source[index]!;
    if (character === ';') {
      output += source.slice(start, index + 1);
      start = index + 1;
      index += 1;
    } else if (character === '{') {
      const end = endOf(source, index);
      const body = source.slice(index + 1, end - 1);
      const [, before = '', prelude = '', after = ''] = /^((?:\s|\/\*.*?\*\/)*)(.*?)(\s*)$/s.exec(
        source.slice(start, index),
      )!;
      const scope = scopeRule.exec(prelude.replaceAll(/\s+/g, ' '));
      if (scope) {
        const design = `[data-design='${scope[2]!}']`;
        const loose: string[] = [];
        output +=
          `${before}/* What is in this design, and not in another one inside it. */ ${fenceOf(design)} ` +
          `{${fenceRules(body, design, false, loose)}}${loose.join('')}`;
      } else if (prelude.startsWith('@scope')) throw new Error(`"${prelude}" is not the scope of a design`);
      else if (groups.test(prelude))
        output += `${before}${prelude}${after}{${fenceRules(body, root, nested, keyframes)}}`;
      else if (root !== null && prelude.startsWith('@keyframes')) keyframes.push(source.slice(start, end));
      else if (root === null || prelude.startsWith('@')) output += source.slice(start, end);
      else {
        const selectors = splitList(prelude.replaceAll(/\/\*.*?\*\//gs, '')).map((one) =>
          fenceSelector(one, root, nested),
        );
        output += `${before}${selectors.join(', ')}${after}{${fenceRules(body, root, true, keyframes)}}`;
      }
      start = end;
      index = end;
    } else index = endOf(source, index);
  }
  return output + source.slice(start);
}

/** Rewrites every `@scope` of a design in a piece of CSS. The rest stays as it is. */
export const fence = (source: string): string => fenceRules(source, null, false);

/** The same for Vite, which reads the source of the designs in the dev server and in the tests. */
export const fencePlugin = {
  postcssPlugin: 'fence',
  OnceExit(root: { toString: () => string; removeAll: () => unknown; append: (css: string) => unknown }): void {
    const source = root.toString();
    if (!source.includes('@scope')) return;
    root.removeAll();
    root.append(fence(source));
  },
};
