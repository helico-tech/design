import { splitList } from './css-parse.ts';

/**
 * A design is written in `@scope ([data-design='x']) to (:scope [data-design])`, so that designs can be inside each other, and
 * with rules inside rules. Browsers read both in a slow way. For each rule in a `@scope` and each element they first look for
 * the scope, and only then whether the rule is about the element. For `&` they look at a whole selector in a selector.
 *
 * This writes the same thing as plain selectors, with one fence around all of them. Nearly every rule then stops at the slot:
 *
 *     :where(…in design x, and in no other design in there…) {
 *       [data-slot='button']& { … }
 *       [data-slot='button']:hover& { … }
 *     }
 *
 * `:where()` adds no weight, so a rule wins from the same rules as before. Two things are less exact than `@scope`. Designs
 * that take turns inside each other can go five deep (a, b, a, b, a), and not six. And in a rule for a button in a toolbar,
 * the toolbar can have a design in it with a toolbar of its own, but not once more in that one.
 *
 * Measured on a table of 500 rows with the CSS of one design, so that the next change does not undo it:
 *
 * - Chromium sorts rules by the value of an attribute, and takes the last attribute that it finds. So the fence is a list:
 *   with one selector in it, or with `[data-slot]` at its end, every rule is held against every element.
 * - It also holds the fence itself against every element. So there is one for all files together, and not one for each.
 * - WebKit sorts rules only by the name of an attribute. An element with a slot is held against each rule that says nothing
 *   but a slot, so it must be quick to see that it is another slot. In `&:hover` that takes longer than in
 *   `[data-slot='button']:hover`.
 * - Before a `+` or `~` Chromium keeps a list of what could stand there, and for `:not([data-design])` alone that is every
 *   element. Then each element that comes or goes makes it look at the whole parent again: a table that people scroll took
 *   60 ms for each step in place of 5. So there it always names something of the element: `[data-slot]:not([data-design])`.
 *   And `* + *` becomes `:not(:first-child)`.
 */

const scopeRule = /^@scope \(\[data-design=(['"]?)([\w-]+)\1\]\) to \(:scope \[data-design\]\)$/;
const groups = /^@(?:media|container|supports|layer|starting-style|scope)\b/;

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
 * sure, else the compound itself.
 */
function markOf(compound: string): string {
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
function nearest(design: string): string {
  const once = `${design} [data-design]:not(${design})`;
  const twice = `${once} ${once}`;
  return `:where(:not(${once} *),${once} ${design} :not(${twice} *),${twice} ${design} *)`;
}

/** What a plain rule is about: an element in the design, but not the element of the design itself. */
function fenceOf(design: string): string {
  const once = `${design} [data-design]:not(${design})`;
  const twice = `${once} ${once}`;
  const plain = `${design} :not([data-design]`;
  // The first one is quick, and true for nearly every element: no other design around it at all.
  const alone = `${plain},[data-design]:not(${design}) *)`;
  return `:where(${alone},${plain},${once} *),${once} ${plain},${twice} *),${twice} ${plain}))`;
}

/** Between `part` and the element is no design. The part may be there again in that design. */
const together = (part: string): string => `:where(:not(${part} [data-design] *),${part} [data-design] ${part} *)`;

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

/** Stands where the `&` was in `[data-slot='toolbar'] &`. What is in front of it can be outside the design. */
const seam = '\uE000';

/** A rule of `@scope`: all of the selector is inside one and the same design, except for a `:scope` in front. */
function fenceSelector(selector: string, root: string): string {
  const parts = withoutAny(compounds(selector));
  const isScope = /^(?::is\()?:scope\b/.test(parts[0]!) || parts[0] === '&';
  if (parts.some((part, index) => part.includes('&') && !(index === 0 && isScope)))
    throw new Error(`"${selector}": outside a rule, "&" can only stand in front`);
  if (parts.some((part, index) => part.includes(':scope') && !(index === 0 && isScope)))
    throw new Error(`"${selector}": only the first part of a selector can be the design itself`);

  const last = parts.length - 1;
  const isBeside = (index: number): boolean => /^[+~]/.test(parts[index + 1] ?? '');
  const written = parts.map((part, index) =>
    (isBeside(index) && markOf(part) === '[data-slot]' ? withMarks(part) : part)
      .replace(seam, '')
      .replaceAll(':scope', root)
      .replaceAll('&', `:where(${root})`),
  );
  const [, compound = '', pseudoElement = ''] =
    // lightningcss writes `:before` with one colon, as in old CSS.
    /^(.*?)(::.*|:(?:before|after|first-line|first-letter)\b.*)?$/s.exec(written[last]!)!;
  // Without a `&`, a rule in the fence would be about what is inside `&`.
  if (isScope && last === 0) return `${compound}:where(&,${root})${pseudoElement}`;
  const first = Math.max(
    Number(isScope),
    parts.findLastIndex((part) => part.includes(seam)),
  );
  const inOne = parts.slice(first + 1).some((part) => /^\s/.test(part))
    ? together(written[first]!.replace(/^[\s>+~]/, ''))
    : '';
  const before = written
    .slice(0, last)
    .map((part, index) =>
      index < first ? part : `${part}${notDesign(isBeside(index) ? markOf(parts[index]!) : '*')}`,
    );
  return `${before.join('')}${compound}${inOne}${isScope ? nearest(written[0]!) : ''}&${pseudoElement}`;
}

const withoutComments = (source: string): string => source.replaceAll(/\/\*.*?\*\//gs, '');

/** What a piece of CSS has in it, in order: text without a block, and blocks with what stands before them. */
function piecesOf(source: string): { text: string; prelude?: string; body?: string }[] {
  const pieces: { text: string; prelude?: string; body?: string }[] = [];
  let start = 0;
  let index = 0;
  while (index < source.length) {
    const end = endOf(source, index);
    if (source[index] === ';') {
      pieces.push({ text: source.slice(start, end) });
      start = end;
    } else if (source[index] === '{') {
      const [, text = '', prelude = ''] = /^((?:\s|\/\*.*?\*\/)*)(.*?)\s*$/s.exec(source.slice(start, index))!;
      pieces.push({ text, prelude, body: source.slice(index + 1, end - 1) });
      start = end;
    }
    index = end;
  }
  pieces.push({ text: source.slice(start) });
  return pieces;
}

/** What a selector weighs. One with brackets is only as heavy as the same one. */
function weightOf(selector: string): string {
  if (/[(#]|::/.test(selector)) return selector;
  const plain = selector.replaceAll(/\[[^\]]*\]/g, '.');
  return `${plain.match(/[.:]/g)?.length ?? 0} ${compounds(plain).filter((one) => /^[\s>+~]?\w/.test(one)).length}`;
}

/** For a selector that goes into an `:is()`: all of it is in one design. The last part gets the rest of the fence there. */
function inOneDesign(selector: string): string {
  const parts = compounds(selector);
  const fenced = parts.map((part, index) => {
    if (index === parts.length - 1) return part;
    return `${part}${notDesign(/^[+~]/.test(parts[index + 1]!) ? markOf(part) : '*')}`;
  });
  return `${fenced.join('')}${parts.slice(1).some((part) => /^\s/.test(part)) ? together(parts[0]!) : ''}`;
}

/** Writes the selector of the rule around it in the place of each `&`. */
function withParent(selector: string, around: readonly string[], isScoped: boolean): string[] {
  if (!selector.includes('&') && selector.includes(':scope'))
    throw new Error(`"${selector}": inside another rule it needs a "&"`);
  const whole = selector.includes('&') ? selector : `& ${selector}`;
  // Browsers say nothing and leave the whole rule out.
  const pseudoElement = around.find((one) => /::|:(?:before|after|first-line|first-letter)\b/.test(one));
  if (pseudoElement !== undefined)
    throw new Error(`"${selector}": a rule in "${pseudoElement}" does nothing. Write it with the whole selector.`);
  // `&` weighs as much as the heaviest of a list, so only those that weigh the same can become rules of their own. And in
  // `& + &` the two can be different ones.
  const isEven = new Set(around.map(weightOf)).size === 1 && whole.split('&').length === 2;
  const listOf = (list: readonly string[]): string => `:is(${(isScoped ? list.map(inOneDesign) : list).join(', ')})`;
  return (isEven || around.length === 1 ? around : [listOf(around)]).map((one) => {
    const plain = one.replace(seam, '');
    const isOne = compounds(plain).length === 1 && !/^[\w*]/.test(plain);
    return whole.replaceAll('&', (_, index: number) => {
      if (index === 0) return one;
      return `${index === whole.indexOf('&') ? seam : ''}${isOne ? plain : listOf([plain])}`;
    });
  });
}

/** Writes every rule in a rule as one of its own, in the same order. */
function flat(source: string, around: readonly string[] | null = null, isScoped = false): string {
  let output = '';
  let declarations = '';
  const close = (): void => {
    const isRule = around !== null && withoutComments(declarations).trim() !== '';
    output += isRule ? `${around.join(', ')} {${declarations}}\n` : declarations;
    declarations = '';
  };
  for (const { text, prelude, body } of piecesOf(source)) {
    declarations += text;
    if (prelude === undefined || body === undefined) continue;
    close();
    if (groups.test(prelude)) output += `${prelude} {${flat(body, around, isScoped || prelude.startsWith('@scope'))}}`;
    else if (prelude.startsWith('@')) output += `${prelude} {${body}}`;
    else {
      const list = splitList(withoutComments(prelude)).map((one) => one.trim());
      output += flat(body, around ? list.flatMap((one) => withParent(one, around, isScoped)) : list, isScoped);
    }
  }
  close();
  return output;
}

/** The blocks of several files after each other as one, so that all rules of a design are in one fence. */
function joined(source: string): string {
  const blocks: { text: string; prelude?: string; body?: string }[] = [];
  for (const piece of piecesOf(source)) {
    const last = blocks.at(-1);
    const isSame = /^@(?:layer|scope)\b/.test(piece.prelude ?? '') && last?.prelude === piece.prelude;
    if (isSame && piece.text.trim() === '') last!.body += `\n${piece.body!}`;
    else blocks.push({ ...piece });
  }
  return blocks
    .map(({ text, prelude, body }) =>
      prelude === undefined
        ? text
        : `${text}${prelude} {${/^@(?:layer|scope)\b/.test(prelude) ? joined(body!) : body!}}`,
    )
    .join('');
}

function fenceRules(source: string, root: string | null, keyframes: string[] = []): string {
  let output = '';
  for (const { text, prelude, body } of piecesOf(source)) {
    output += text;
    if (prelude === undefined || body === undefined) continue;
    const scope = scopeRule.exec(prelude.replaceAll(/\s+/g, ' '));
    if (scope) {
      const design = `[data-design='${scope[2]!}']`;
      const loose: string[] = [];
      output += `/* What is in this design, and not in another one inside it. */ `;
      output += `${fenceOf(design)} {${fenceRules(body, design, loose)}}${loose.join('')}`;
    } else if (prelude.startsWith('@scope')) throw new Error(`"${prelude}" is not the scope of a design`);
    else if (groups.test(prelude)) output += `${prelude} {${fenceRules(body, root, keyframes)}}`;
    else if (root !== null && prelude.startsWith('@keyframes')) keyframes.push(`${prelude} {${body}}`);
    else if (root === null || prelude.startsWith('@')) output += `${prelude} {${body}}`;
    else {
      const selectors = splitList(prelude).map((one) => fenceSelector(one, root));
      output += `${selectors.join(', ')} {${body}}`;
    }
  }
  return output;
}

/** Rewrites every `@scope` of a design and every rule in a rule in a piece of CSS. */
export const fence = (source: string): string => fenceRules(joined(flat(source)), null).replaceAll(seam, '');

/** The same for Vite, which reads the source of the designs in the dev server and in the tests. */
export const fencePlugin = {
  postcssPlugin: 'fence',
  OnceExit(root: { toString: () => string; removeAll: () => unknown; append: (css: string) => unknown }): void {
    const source = root.toString();
    if (!source.includes('[data-slot')) return;
    root.removeAll();
    root.append(fence(source));
  },
};
