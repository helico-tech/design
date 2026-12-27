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
 *
 * Chromium needs one more thing. Before a `+` or `~` it keeps a list of what could stand there, and for `:not([data-design])`
 * alone that is every element. Then each element that comes or goes makes it look at the whole parent again: a table that
 * people scroll took 60 ms for each step in place of 5. So a fence always names something of the element that it is about:
 * `[data-slot]:not([data-design])`. And `* + *` becomes `:not(:first-child)`.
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

/** What is in the brackets of these says what an element does not have, or what is around it. */
const notItself = /:(?:not|has|where|is|nth-[\w-]+)\(/;

/**
 * Something that every element of this compound has, to write in front of a `:not()`: the attribute `data-slot` if it is
 * sure, else the compound itself. `outer` is the mark of the rule around it, for `&`.
 */
function markOf(compound: string, outer = '*'): string {
  // The rule around it is about the same element.
  if (outer === '[data-slot]' && compound.includes('&')) return outer;
  const own = compound
    .trim()
    .replace(/^[>+~]\s*/, '')
    .replace(/(?:::|:(?:before|after|first-line|first-letter)\b).*$/s, '')
    .replaceAll('&', '');
  if (own === '' || own === '*') return '*';
  const [positive = ''] = own.split(notItself);
  if (positive.includes('[data-slot')) return '[data-slot]';
  const list = /^:is\(([\s\S]*)\)/.exec(own)?.[1];
  if (list !== undefined && splitList(list).every((one) => markOf(compounds(one).at(-1)!) === '[data-slot]'))
    return '[data-slot]';
  return own;
}

/** Adds no weight, and is quick: most elements of a page are not the element of a design. */
const notDesign = (mark: string): string => `:where(${mark === '*' ? '' : mark}:not([data-design]))`;

/**
 * In `design`, and in no other one inside it. Two designs can take turns, so this looks at one turn, at the next one, and at
 * everything after that.
 */
function nearest(design: string, mark = '*'): string {
  const once = `${design} [data-design]:not(${design})`;
  const twice = `${once} ${once}`;
  const own = mark === '*' ? '' : mark;
  return `:where(${own}:not(${once} ${mark}),${once} ${design} ${own}:not(${twice} ${mark}),${twice} ${design} ${mark})`;
}

/** Between `part` and the element is no design. The part may be there again in that design. */
const together = (part: string): string => `:where(:not(${part} [data-design] *),${part} [data-design] ${part} *)`;

/** What a plain rule is about: an element in the design, but not the element of the design itself. */
const fenceOf = (root: string, mark: string): string =>
  `:where(${root} ${mark === '*' ? '' : mark}:not([data-design]))${nearest(root, mark)}`;

/**
 * The same for what a `:not()` or `:is()` of the design asks before a `+` or `~`, such as `:not(:empty)`. The attribute adds no
 * weight, and the element has it.
 */
function withMarks(part: string): string {
  const start = /:(?:not|is|where)\(/.exec(part);
  if (!start) return part;
  const open = start.index + start[0].length;
  let depth = 1;
  let end = open;
  for (; end < part.length && depth > 0; end += 1) {
    if (part[end] === '(') depth += 1;
    if (part[end] === ')') depth -= 1;
  }
  const list = splitList(part.slice(open, end - 1)).map((one) => {
    const inside = compounds(one);
    const [, combinator = '', last = ''] = /^([\s>+~]?)(.*)$/s.exec(inside.at(-1)!)!;
    const names = /^[\w*&[]/.test(last);
    return `${inside.slice(0, -1).join('')}${combinator}${names ? last : `:where([data-slot])${withMarks(last)}`}`;
  });
  return `${part.slice(0, open)}${list.join(', ')})${withMarks(part.slice(end))}`;
}

/** Any element before something else: then that is not the first one. */
function withoutAny(parts: readonly string[]): string[] {
  const result: string[] = [];
  for (const [index, part] of parts.entries()) {
    const own = part.replace(/^[\s>+~]/, '');
    if (own === '*' && /^[+~]/.test(parts[index + 1] ?? '')) {
      // Of three in a row the second one is not the first one either.
      if (/^[+~]/.test(part)) return [...parts];
      const [, compound = '', pseudoElement = ''] =
        /^(.*?)(::.*|:(?:before|after|first-line|first-letter)\b.*)?$/s.exec(parts[index + 1]!.slice(1))!;
      return [
        ...result,
        `${/^[\s>]/.exec(part)?.[0] ?? ''}${compound}:where(:not(:first-child))${pseudoElement}`,
        ...parts.slice(index + 2),
      ];
    }
    result.push(part);
  }
  return result;
}

/** The rules of `@scope`: all of the selector is inside one and the same design, except for a `:scope` in front. */
function fenceSelector(selector: string, root: string, nested: boolean, outer: string, body: string): string {
  const parts = withoutAny(compounds(selector));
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
  const written = parts.map((part, index) => {
    const isBeside = /^[+~]/.test(parts[index + 1] ?? '') && markOf(part, outer) === '[data-slot]';
    const own = (isBeside ? withMarks(part) : part).replaceAll(':scope', root);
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
  else if (!compound.includes('&')) fence = notDesign(hasBeside('', body) ? markOf(compound, outer) : '*');
  if (isScope) fence = `${nearest(written[0]!)}${fence}`;
  // A `&` can also have something in front that is outside the design.
  const first = nested ? parts.findIndex((part) => part.includes('&')) : Number(isScope);
  if (parts.slice(first + 1).some((part) => /^\s/.test(part)))
    fence = `${together(written[first]!.replace(/^[\s>+~]/, ''))}${fence}`;

  const before = written
    .slice(0, last)
    .map((part, index) =>
      index < first || (nested && index === first)
        ? part
        : `${part}${notDesign(/^[+~]/.test(parts[index + 1]!) ? markOf(part, outer) : '*')}`,
    );
  return `${before.join('')}${compound}${fence}${pseudoElement}`;
}

/** If a rule or a rule in it is about something beside something else. Only there a mark is of use. */
function hasBeside(prelude: string, body: string): boolean {
  // Declarations can stand in front, with a `+` in a `calc()`.
  const selector = prelude
    .replaceAll(/\/\*.*?\*\//gs, '')
    .split(';')
    .at(-1)!;
  return /[+~]/.test(selector) || rulesIn(body).some((rule) => hasBeside(rule.prelude, rule.body));
}

/** The mark that the elements of a rule have, and all of them when it is a group of rules. */
function markOfRule(prelude: string, body: string): string {
  if (groups.test(prelude)) {
    const marks = new Set(rulesIn(body).map((rule) => markOfRule(rule.prelude, rule.body)));
    return marks.size === 1 ? [...marks][0]! : '*';
  }
  if (prelude.startsWith('@')) return '[data-slot]';
  const marks = splitList(prelude.replaceAll(/\/\*.*?\*\//gs, '')).map((one) => {
    const parts = compounds(one);
    // The fence is not about the design itself.
    return parts.length === 1 && /^(?:&|:scope|:is\(:scope)/.test(parts[0]!) ? '*' : markOf(parts.at(-1)!);
  });
  if (marks.every((mark) => mark === '[data-slot]')) return '[data-slot]';
  if (marks.includes('*') || !hasBeside(prelude, body)) return '*';
  return marks.length === 1 ? marks[0]! : `:is(${marks.join(',')})`;
}

/** The rules of a block, each with what stands before it. */
function rulesIn(source: string): { prelude: string; body: string; text: string }[] {
  const rules: { prelude: string; body: string; text: string }[] = [];
  let start = 0;
  let index = 0;
  while (index < source.length) {
    const end = endOf(source, index);
    if (source[index] === '{') {
      const [, prelude = ''] = /^(?:\s|\/\*.*?\*\/)*(.*?)\s*$/s.exec(source.slice(start, index))!;
      rules.push({ prelude, body: source.slice(index + 1, end - 1), text: source.slice(start, end) });
      start = end;
    }
    index = end;
  }
  const rest = source.slice(start);
  if (rest !== '' && rules.length > 0) rules.at(-1)!.text += rest;
  return rules;
}

/** The rules in their order, those with one mark together. A fence is long, so there are as few as can be. */
function byMark(source: string): { mark: string; rules: string }[] {
  const blocks: { mark: string; rules: string; needsMark: boolean }[] = [];
  for (const { prelude, body, text } of rulesIn(source)) {
    const mark = markOfRule(prelude, body);
    const needsMark = mark !== '*' && hasBeside(prelude, body);
    const last = blocks.at(-1);
    // The one that needs no mark goes with those that have none.
    if (last && (last.mark === mark || (last.mark === '*' && !needsMark) || (mark === '*' && !last.needsMark))) {
      if (mark === '*') last.mark = mark;
      last.rules += text;
      last.needsMark ||= needsMark;
    } else blocks.push({ mark, rules: text, needsMark });
  }
  return blocks;
}

function fenceRules(
  source: string,
  root: string | null,
  nested: boolean,
  keyframes: string[] = [],
  outer = '*',
): string {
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
        output += `${before}/* What is in this design, and not in another one inside it. */`;
        for (const { mark, rules } of byMark(body))
          output += ` ${fenceOf(design, mark)} {${fenceRules(rules, design, false, loose)}}`;
        output += loose.join('');
      } else if (prelude.startsWith('@scope')) throw new Error(`"${prelude}" is not the scope of a design`);
      else if (groups.test(prelude))
        output += `${before}${prelude}${after}{${fenceRules(body, root, nested, keyframes, outer)}}`;
      else if (root !== null && prelude.startsWith('@keyframes')) keyframes.push(source.slice(start, end));
      else if (root === null || prelude.startsWith('@')) output += source.slice(start, end);
      else {
        const list = splitList(prelude.replaceAll(/\/\*.*?\*\//gs, ''));
        const selectors = list.map((one) => fenceSelector(one, root, nested, outer, body));
        const isMarked = list.every((one) => markOf(compounds(one).at(-1)!, outer) === '[data-slot]');
        const mark = isMarked ? '[data-slot]' : '*';
        output += `${before}${selectors.join(', ')}${after}{${fenceRules(body, root, true, keyframes, mark)}}`;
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
