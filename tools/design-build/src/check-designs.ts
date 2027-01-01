import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { publicTokens } from '../../../packages/ui/src/design/tokens.ts';
import { rawColorInCss } from './colors.ts';
import { type CssFile, type FlatRule, flatten, parseCss, splitList } from './css-parse.ts';
import { fence } from './fence.ts';
import { type DesignPackage, root } from './paths.ts';
import type { ComponentSpec, ComponentState } from './specs.ts';

/**
 * What every design package must have, read from its source. The check knows no component by name: it compares the CSS
 * with `slots.json`, so a new component fails here in every design until each of them has a look for it.
 */

/** How a state shows in the DOM. One of these must be in a selector together with a slot of the component. */
export const stateSelectors: Record<ComponentState, readonly string[]> = {
  active: [':active'],
  checked: ['[data-checked]'],
  complete: ['[data-complete]'],
  disabled: ['[data-disabled]', ':disabled'],
  dragging: ['[data-dragging]'],
  empty: ['[data-empty]'],
  focus: [':focus-visible', ':focus-within', ':focus', '[data-focused]'],
  highlighted: ['[data-highlighted]'],
  hover: [':hover'],
  indeterminate: ['[data-indeterminate]'],
  invalid: ['[data-invalid]'],
  loading: ['[data-loading]'],
  open: ['[data-popup-open]', '[data-panel-open]', '[data-open]'],
  pressed: ['[data-pressed]'],
  readonly: ['[data-readonly]'],
  selected: ['[data-selected]'],
  struck: ['[data-struck]'],
  target: ['[data-target]'],
};
/** Browsers make these states, so the kit and the screenshots need a way to force them. */
const forcedStates = new Set<ComponentState>(['active', 'focus', 'hover']);

/** Set by Base UI, or by a component of ours that measures. */
const baseUiVariables = new Set([
  '--accordion-panel-height',
  '--active-tab-bottom',
  '--active-tab-left',
  '--active-tab-right',
  '--active-tab-top',
  '--active-tab-width',
  '--active-tab-height',
  '--anchor-height',
  '--anchor-width',
  '--available-height',
  '--available-width',
  '--collapsible-panel-height',
  '--collapsible-panel-width',
  '--drawer-frontmost-height',
  '--drawer-height',
  '--drawer-snap-point-offset',
  '--drawer-swipe-movement-x',
  '--drawer-swipe-movement-y',
  '--drawer-swipe-progress',
  '--drawer-swipe-strength',
  '--nested-dialogs',
  '--nested-drawers',
  '--positioner-height',
  '--positioner-width',
  '--scroll-area-thumb-height',
  '--scroll-area-thumb-width',
  '--toast-height',
  '--toast-index',
  '--toast-offset-y',
  '--toast-swipe-movement-x',
  '--toast-swipe-movement-y',
  '--transform-origin',
  // Of `structure.css`, for whatever has `data-color`.
  '--ui-category-dash',
  '--ui-category-fill',
  '--ui-category-line',
  '--ui-category-muted',
  '--ui-category-on-fill',
  '--ui-category-text',
  '--ui-category-texture',
  // Of `structure.css`, for whatever has `data-scale` and `data-step`.
  '--ui-step-fill',
  '--ui-step-on-fill',
  '--ui-step-part',
  // How much of its range a meter shows, from 0 to 1.
  '--ui-part',
  // Where a `RangeIndicator` has its normal range and its target, from 0 to 1.
  '--ui-range-end',
  '--ui-range-start',
  '--ui-range-target',
  // The height of the rows of one table.
  '--ui-table-row',
  '--ui-thumb-size',
  '--ui-thumb-start',
]);

const slotIn = (slot: string): RegExp => new RegExp(`\\[data-slot=['"]?${slot}['"]?\\]`);
const attributeIn = (name: string, value: string): RegExp => new RegExp(`\\[data-${name}=['"]?${value}['"]?\\]`);

/** What a selector asks for. Inside `:not()` it says what an element must not have, and that is no look for it. */
export function positivePart(selector: string): string {
  let result = '';
  let depth = 0;
  for (let index = 0; index < selector.length; index += 1) {
    if (depth === 0 && selector.startsWith(':not(', index)) {
      depth = 1;
      index += 4;
      continue;
    }
    if (depth > 0) {
      if (selector[index] === '(') depth += 1;
      if (selector[index] === ')') depth -= 1;
    } else result += selector[index];
  }
  return result;
}

/** `selector` without the parts between the brackets of these functions. */
function without(functions: RegExp, selector: string): string {
  let result = selector;
  for (let match = functions.exec(result); match; match = functions.exec(result)) {
    let depth = 0;
    let end = match.index;
    for (; end < result.length; end += 1) {
      if (result[end] === '(') depth += 1;
      if (result[end] === ')' && --depth === 0) break;
    }
    result = result.slice(0, match.index) + result.slice(end + 1);
  }
  return result;
}

/**
 * Whether a part of the selector is only `:has(...)`, without the name of what has it. The browser then asks it of every
 * element around, again for each change: four of these made one page twenty times slower.
 */
export function hasOnItsOwn(selector: string): boolean {
  const parts: string[] = [''];
  let depth = 0;
  for (const character of selector) {
    if ('(['.includes(character)) depth += 1;
    if (')]'.includes(character)) depth -= 1;
    if (depth === 0 && /[\s>+~]/.test(character)) parts.push('');
    else parts[parts.length - 1] += character;
  }
  return parts.some((part) => part.includes(':has(') && !/[[.#&]|^[a-z]|:scope/.test(without(/:(?:has|not)\(/, part)));
}

/** The parts of a selector between its combinators, each with the one in front of it. */
function partsOf(selector: string): { combinator: string; text: string }[] {
  const parts = [{ combinator: '', text: '' }];
  let depth = 0;
  for (const character of selector.trim().replaceAll(/\s*([>+~])\s*(?!=)/g, '$1')) {
    if ('(['.includes(character)) depth += 1;
    if (')]'.includes(character)) depth -= 1;
    if (depth === 0 && /[\s>+~]/.test(character)) parts.push({ combinator: character, text: '' });
    else parts.at(-1)!.text += character;
  }
  return parts;
}

/** What is between the brackets of these functions, one list for each time that one is there. */
function listsIn(functions: RegExp, part: string): string[][] {
  const lists: string[][] = [];
  for (const match of part.matchAll(functions)) {
    const start = match.index + match[0].length;
    let end = start;
    for (let depth = 1; end < part.length && depth > 0; end += 1) {
      if (part[end] === '(') depth += 1;
      if (part[end] === ')') depth -= 1;
    }
    lists.push(splitList(part.slice(start, end - 1)));
  }
  return lists;
}

/**
 * Whether every element of this part has something by which a browser finds it: an attribute, and for `tags` also a name. Not
 * `div`, because the rows of a list are that too.
 */
function isNamed(part: string, tags: boolean): boolean {
  const own = without(/:[\w-]+\(/, part);
  if (/[[.#]|:scope|:root/.test(own) || (tags && /^(?!div\b)[a-z]/.test(own))) return true;
  return listsIn(/:(?:is|where)\(/g, part).some((list) =>
    list.every((one) => isNamed(partsOf(one).at(-1)!.text, tags)),
  );
}

/** What is around a whole page, and so around its tables. */
const holdsPage = /\[data-slot=['"]?app-shell(?:-(?:body|column|split|center|main|content))?['"]?\]|:scope/;
/** The parts of the frame. They are there on every page, so the browser always has to know what the selector says. */
const isOfFrame = /\[data-(?:slot=['"]?app-shell|region|part)\b/;

/**
 * Whether Chromium looks at every row of a table again when one comes or goes. That made each step of a table that people
 * scroll ten times slower. Two forms do it. One is a `+` or `~` between two parts that no attribute names, such as `h2 + *`.
 * The fence repairs `* + *` itself. The other is a part of the frame that asks for something anywhere in the page, such as
 * `[data-slot='app-shell-main']:has([data-slot='table']) + footer`. As the last part, `:has()` is no problem: that element
 * can set a `--_name`, and a part asks for it with `@container style(...)`.
 */
export function looksAtAllRows(selector: string, isInside = false): boolean {
  const parts = partsOf(selector);
  return parts.some(({ combinator, text }, index) => {
    const before = parts[index - 1]?.text ?? '';
    const isBeside = (combinator === '+' || combinator === '~') && before !== '' && (isInside || before !== '*');
    if (isBeside && !isNamed(before, false) && !isNamed(text, true)) return true;
    const asksPage =
      index < parts.length - 1 &&
      holdsPage.test(without(/:(?:has|not)\(/, text)) &&
      listsIn(/:has\(/g, text).some((list) =>
        list.some((one) => !/^[+>~]/.test(one) || partsOf(one).some((part) => part.combinator === ' ')),
      );
    if (asksPage && isOfFrame.test(parts.at(-1)!.text)) return true;
    return listsIn(/:(?:is|where|not|has)\(/g, text).some((list) => list.some((one) => looksAtAllRows(one, true)));
  });
}

interface DesignFile {
  name: string;
  css: CssFile;
  rules: FlatRule[];
}

function readFiles(dir: string, problems: string[]): DesignFile[] {
  const src = path.join(dir, 'src');
  if (!existsSync(src)) return [];
  return readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.css') && !name.endsWith('.gen.css'))
    .flatMap((name) => {
      try {
        const source = readFileSync(path.join(src, name), 'utf8');
        const css = parseCss(source);
        // For what it refuses. The build uses the result.
        fence(source);
        return [{ name, css, rules: flatten(css.rules) }];
      } catch (error) {
        problems.push(`src/${name}: ${error instanceof Error ? error.message : String(error)}`);
        return [];
      }
    });
}

/**
 * A slot or state that needs nothing in this design is named in a comment in the CSS file of its component, with the
 * reason: `@unstyled select-group: the space between groups belongs to the label`. With both, only that part does not show
 * that state: `@unstyled slider-value invalid: the line is red`. The tests of the kit read these.
 */
function readUnstyled(spec: ComponentSpec, { name, css }: DesignFile, problems: string[]): Set<string> {
  const result = new Set<string>();
  for (const { text, line } of css.comments) {
    const exceptions = text.matchAll(/@unstyled\s+([\w-]+)(?: ([\w-]+)(?=:))?(?::\s*(\S[^\n]*))?/g);
    for (const [, part = '', state = '', reason = ''] of exceptions) {
      const known =
        spec.slots.includes(part) ||
        (spec.states as readonly string[]).includes(part) ||
        part in (spec.attributes ?? {});
      if (!known)
        problems.push(`src/${name}:${line}: @unstyled names "${part}", which is no slot, state or attribute here`);
      else if (!reason) problems.push(`src/${name}:${line}: @unstyled ${part} needs a reason after a colon`);
      else if (state && !(spec.slots.includes(part) && (spec.states as readonly string[]).includes(state)))
        problems.push(`src/${name}:${line}: @unstyled "${part} ${state}" is not a slot and a state of it`);
      if (!state) result.add(part);
    }
  }
  return result;
}

const usedPrivateVariables = (files: readonly DesignFile[]): Set<string> =>
  new Set(
    files.flatMap(({ rules }) =>
      rules.flatMap(({ declarations, atRules }) => [
        ...declarations.flatMap(({ value }) =>
          [...value.matchAll(/var\(\s*(--_[\w-]+)/g)].map(([, name = '']) => name),
        ),
        // `@container style(--_name: 1)`
        ...atRules.flatMap((rule) => [...rule.matchAll(/\bstyle\(\s*(--_[\w-]+)/g)].map(([, name = '']) => name)),
      ]),
    ),
  );

function checkComponent(spec: ComponentSpec, files: readonly DesignFile[]): string[] {
  const file = `src/${spec.name}.css`;
  const ownFile = files.find(({ name }) => name === `${spec.name}.css`);
  if (!ownFile) return [`${file} is missing`];
  const problems: string[] = [];
  const unstyled = readUnstyled(spec, ownFile, problems);
  const layoutOnly = new Set(Array.isArray(spec.structural) ? (spec.structural as readonly string[]) : []);
  const used = usedPrivateVariables(files);
  const selectors = files.flatMap(({ rules }) =>
    rules
      // A rule that only fills a variable that nothing reads changes nothing on the screen.
      .filter(({ declarations }) =>
        declarations.some(({ property }) => !property.startsWith('--_') || used.has(property)),
      )
      .flatMap((rule) => rule.selectors.map(positivePart)),
  );
  const ownSlots = spec.slots.map(slotIn);
  const own = selectors.filter((selector) => ownSlots.some((slot) => slot.test(selector)));

  for (const slot of spec.slots) {
    const styled = own.some((selector) => slotIn(slot).test(selector));
    if (!styled && !unstyled.has(slot) && !layoutOnly.has(slot))
      problems.push(`${file}: no rule for the slot "${slot}"`);
    if (styled && unstyled.has(slot)) problems.push(`${file}: "${slot}" is @unstyled and has a rule`);
  }
  for (const [axis, [, ...others]] of Object.entries(spec.axes)) {
    // The first value is the default: it may be the rule without an attribute.
    const where = spec.everywhere?.includes(axis) ? selectors : own;
    for (const value of others) {
      if (!where.some((selector) => attributeIn(axis, value).test(selector))) {
        problems.push(`${file}: no rule for data-${axis}="${value}"`);
      }
    }
  }
  for (const element of spec.elements ?? []) {
    const named = new RegExp(`(?<![\\w-])${element}(?![\\w-])`);
    // The names of slots do not count: `[data-slot='table']` is no rule for a table of the app.
    if (!own.some((selector) => named.test(selector.replaceAll(/\[[^\]]*\]/g, ''))))
      problems.push(`${file}: no rule for <${element}>`);
  }
  for (const [attribute, values] of Object.entries(spec.attributes ?? {})) {
    if (spec.optional?.includes(attribute)) continue;
    const missing =
      values.length === 0
        ? own.some((selector) => selector.includes(`[data-${attribute}]`))
          ? []
          : [`[data-${attribute}]`]
        : values
            .slice(1)
            .filter((value) => !own.some((selector) => attributeIn(attribute, value).test(selector)))
            .map((value) => `data-${attribute}="${value}"`);
    if (!unstyled.has(attribute)) for (const one of missing) problems.push(`${file}: no rule for ${one}`);
    else if (missing.length === 0) problems.push(`${file}: "${attribute}" is @unstyled and has a rule`);
  }
  for (const state of spec.states) {
    const styled = own.some((selector) => stateSelectors[state].some((text) => selector.includes(text)));
    if (!styled && !unstyled.has(state)) {
      problems.push(`${file}: no rule for the state "${state}" (${stateSelectors[state].join(' or ')})`);
    }
    if (styled && unstyled.has(state)) problems.push(`${file}: "${state}" is @unstyled and has a rule`);
    if (styled && forcedStates.has(state) && !own.some((selector) => attributeIn('look', state).test(selector))) {
      problems.push(`${file}: "${state}" must also work as [data-look='${state}']`);
    }
  }
  return problems;
}

/** Nothing may be selected outside the scope of the design, or two designs in one page would mix. */
function checkScope({ id }: DesignPackage, { name, css, rules }: DesignFile, prefix: string): string[] {
  const problems: string[] = [];
  const scopeStart = new RegExp(`^@scope \\(\\[data-design=['"]${id}['"]\\]\\) to \\(:scope \\[data-design\\]\\)$`);
  const rootSelector = new RegExp(`^:root\\[data-design=['"]${id}['"]\\]`);
  for (const { atRules, selectors, line, declarations } of rules) {
    if (declarations.length === 0) continue;
    if (selectors.some((selector) => /::[\w-]*placeholder\b/.test(selector))) {
      problems.push(
        `src/${name}:${line}: Firefox does not paint "::placeholder" in @scope. Set --ui-color-text-placeholder on the input`,
      );
    }
    const slow = selectors.find(hasOnItsOwn);
    if (slow)
      problems.push(`src/${name}:${line}: "${slow}" asks :has() of every element. Name the slot in front of it`);
    const wide = selectors.find((selector) => looksAtAllRows(selector));
    if (wide)
      problems.push(
        `src/${name}:${line}: "${wide}" makes Chromium look at every row of a table when one comes. See looksAtAllRows() for what to write`,
      );
    const keyframes = atRules.find((rule) => rule.startsWith('@keyframes'));
    if (keyframes) {
      if (!keyframes.startsWith(`@keyframes ${prefix}-`)) {
        problems.push(`src/${name}:${line}: ${keyframes} is visible to the whole page, name it ${prefix}-...`);
      }
      continue;
    }
    if (!atRules.includes('@layer components')) {
      problems.push(`src/${name}:${line}: "${selectors[0]}" is not in @layer components`);
    }
    if (!atRules.some((rule) => scopeStart.test(rule)) && !selectors.every((selector) => rootSelector.test(selector))) {
      problems.push(
        `src/${name}:${line}: "${selectors[0]}" is not in @scope ([data-design='${id}']) to (:scope [data-design])`,
      );
    }
  }
  for (const { prelude, line } of css.rules) {
    if (prelude === '@font-face') problems.push(`src/${name}:${line}: the app loads fonts, a design only names them`);
  }
  for (const { text, line } of css.statements) {
    if (text.startsWith('@import') && !/^@import '\.\/[\w.-]+\.css'$/.test(text)) {
      problems.push(`src/${name}:${line}: ${text} must import a file of this package`);
    }
  }
  return problems;
}

/** Colours, unknown variables and times that do not stop for reduced motion. */
function checkValues({ name, rules }: DesignFile, variables: ReadonlySet<string>): string[] {
  const problems: string[] = [];
  for (const { declarations, atRules } of rules) {
    for (const { property, value, line } of declarations) {
      const where = `src/${name}:${line}: ${property}: ${value}`;
      // The colour of a mask is never seen, only whether it is there.
      const color = property.includes('mask') ? undefined : rawColorInCss(value);
      if (color) problems.push(`${where}\n      has the raw colour "${color}". Use a token`);
      for (const [, variable = '', next = ''] of value.matchAll(/var\(\s*(--[\w-]+)\s*([,)])/g)) {
        if (next === ')' && !variables.has(variable)) {
          problems.push(`${where}\n      uses ${variable}, which nothing defines`);
        }
      }
      if (property === 'text-wrap') {
        problems.push(`${where}\n      also ends the "nowrap" of a text that is cut off. Use text-wrap-style`);
      }
      if (/\burl\(/.test(value))
        problems.push(`${where}\n      loads a file, which a strict content policy blocks. Use an icon`);
      if (/!important/.test(value)) problems.push(`${where}\n      needs no !important, the layers decide`);
      const inKeyframes = atRules.some((rule) => rule.startsWith('@keyframes'));
      if (!inKeyframes && /^(?:transition|animation)(?:-duration|-delay)?$/.test(property)) {
        const times = splitList(value).filter((part) => /(?<![\w-])\d*\.?\d*[1-9]\d*m?s(?![\w-])/.test(part));
        if (times.length > 0)
          problems.push(`${where}\n      must use var(--ui-duration-*), which is 0 with reduced motion`);
      }
    }
  }
  return problems;
}

/** One message per gap, without the name of the design. Empty when it is complete. */
export function checkDesign(design: DesignPackage, specs: readonly ComponentSpec[]): string[] {
  const problems: string[] = [];
  const files = readFiles(design.dir, problems);
  for (const spec of specs) if (spec.structural !== true) problems.push(...checkComponent(spec, files));

  const tokenFile = path.join(design.dir, 'src/tokens.gen.css');
  const tokenCss = existsSync(tokenFile) ? readFileSync(tokenFile, 'utf8') : '';
  const privateNames = [...tokenCss.matchAll(/^\s*(--(?!ui-)([a-z]+)-[\w-]+):/gm)];
  const prefix = privateNames[0]?.[2] ?? design.id;
  const declared = files.flatMap(({ rules }) =>
    rules.flatMap(({ declarations }) => declarations.map(({ property }) => property)),
  );
  const variables = new Set([
    ...Object.keys(publicTokens).map((name) => `--ui-${name}`),
    ...privateNames.map(([, name = '']) => name),
    // A design may give a public token another value, but not add one.
    ...declared.filter((property) => property.startsWith('--') && !property.startsWith('--ui-')),
    ...baseUiVariables,
  ]);
  for (const property of new Set(declared)) {
    const allowed = [`--${prefix}-`, '--_', '--ui-'].some((start) => property.startsWith(start));
    if (property.startsWith('--') && !allowed) {
      problems.push(`${property} needs the prefix --${prefix}- (or --_ inside one component)`);
    }
    if (property.startsWith('--ui-') && !variables.has(property)) problems.push(`${property} is not a public token`);
  }

  const used = usedPrivateVariables(files);
  for (const property of new Set(declared)) {
    if (property.startsWith('--_') && !used.has(property)) problems.push(`${property} is set, and nothing uses it`);
  }

  const styles = files.find(({ name }) => name === 'styles.css');
  if (styles) {
    const imported = styles.css.statements.flatMap(({ text }) => /^@import '\.\/([\w.-]+)'/.exec(text)?.[1] ?? []);
    const expected = [...files.map(({ name }) => name).filter((name) => name !== 'styles.css'), 'tokens.gen.css'];
    for (const name of expected) if (!imported.includes(name)) problems.push(`src/styles.css does not import ${name}`);
    for (const name of imported)
      if (!expected.includes(name)) problems.push(`src/styles.css imports ${name}, which is not there`);
  } else {
    problems.push('src/styles.css is missing');
  }

  for (const file of files) problems.push(...checkScope(design, file, prefix), ...checkValues(file, variables));

  const index = path.join(design.dir, 'src/index.ts');
  if (!existsSync(index)) problems.push('src/index.ts is missing');
  else if (!new RegExp(`export const ${design.id}\\b`).test(readFileSync(index, 'utf8'))) {
    problems.push(`src/index.ts must export the design as "${design.id}"`);
  }
  return problems.map((problem) => problem.replaceAll(`${root}/`, ''));
}
