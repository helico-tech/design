import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { defineConfig, Logger, parse, type TokenNormalized, type TokenNormalizedSet } from '@terrazzo/parser';
import { categoryNames, publicTokens, type TokenType } from '../../../packages/ui/src/design/tokens.ts';

/**
 * DTCG 2025.10 token files to one CSS file.
 *
 * A design has `tokens/<id>.resolver.json` with at least the modifier `scheme` (light, dark). The two schemes become
 * one declaration with `light-dark()`, so system scheme, forced scheme and nested dark areas all follow the single
 * property `color-scheme`. Every other modifier becomes a block with only the tokens that it changes.
 *
 * Token ids are paths: `ui.color.accent` is the public `--ui-color-accent`, `cup.edge.top` the private
 * `--cup-edge-top`.
 */

const schemes = ['light', 'dark'] as const;

/**
 * Modifiers that mean the same in every design, in the order in which their blocks are written.
 *
 * All blocks have the same weight, because extra attributes stand in `:where()`. So the last one wins, and that is what a
 * person needs (a finger, more contrast) and not what an app chose (density, a private modifier).
 */
const sharedModifiers: Record<string, (design: string, context: string) => { selector: string; media?: string }[]> = {
  density: (design, context) => [{ selector: `${design}:where([data-density='${context}'])` }],
  pointer: (design) => [{ selector: design, media: '(pointer: coarse)' }],
  contrast: (design) => [{ selector: design, media: '(prefers-contrast: more)' }],
  transparency: (design) => [
    { selector: `${design}:where([data-transparency='reduced'])` },
    { selector: design, media: '(prefers-reduced-transparency: reduce)' },
  ],
  window: (design) => [{ selector: `${design}:where([data-window='inactive'])` }],
  motion: (design) => [{ selector: design, media: '(prefers-reduced-motion: reduce)' }],
};
const lateModifiers = new Set(['transparency', 'window', 'motion']);

export interface TokenProblem {
  message: string;
}

export class TokenError extends Error {
  constructor(design: string, problems: readonly string[]) {
    super(`Tokens of "${design}" are not complete.\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
    this.name = 'TokenError';
  }
}

interface ColorValue {
  colorSpace: string;
  components: readonly (number | 'none')[];
  alpha?: number;
  hex?: string;
}

const round = (value: number, digits: number): string => String(Number(value.toFixed(digits)));

function toHex(components: readonly number[]): string {
  return `#${components
    .map((part) =>
      Math.round(part * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

export function colorToCss(value: ColorValue): string {
  const components = value.components.map((part) => (part === 'none' ? 0 : part));
  const alpha = value.alpha ?? 1;
  if (value.colorSpace === 'srgb') {
    if (alpha === 1) return toHex(components);
    return `rgb(${components.map((part) => Math.round(part * 255)).join(' ')} / ${round(alpha, 3)})`;
  }
  if (value.colorSpace === 'oklch') {
    const [lightness = 0, chroma = 0, hue = 0] = components;
    const parts = `${round(lightness, 4)} ${round(chroma, 4)} ${round(hue, 2)}`;
    return alpha === 1 ? `oklch(${parts})` : `oklch(${parts} / ${round(alpha, 3)})`;
  }
  throw new Error(`colour space "${value.colorSpace}" is not supported, use srgb or oklch`);
}

interface Dimension {
  value: number;
  unit: string;
}
interface ShadowLayer {
  color: ColorValue;
  offsetX: Dimension;
  offsetY: Dimension;
  blur: Dimension;
  spread: Dimension;
  inset?: boolean;
}

const size = ({ value, unit }: Dimension): string => (value === 0 ? '0px' : `${value}${unit}`);
const pair = (light: string, dark: string): string => (light === dark ? light : `light-dark(${light}, ${dark})`);

function shadowToCss(light: readonly ShadowLayer[], dark: readonly ShadowLayer[]): string {
  if (light.length !== dark.length) throw new Error('light and dark need the same number of shadow layers');
  if (light.length === 0) return 'none';
  const geometry = (layer: ShadowLayer): string =>
    `${layer.inset ? 'inset ' : ''}${[layer.offsetX, layer.offsetY, layer.blur, layer.spread].map(size).join(' ')}`;
  return light
    .map((layer, index) => {
      const other = dark[index]!;
      if (geometry(layer) !== geometry(other)) {
        throw new Error('light and dark may only differ in shadow colour, not in geometry');
      }
      return `${geometry(layer)} ${pair(colorToCss(layer.color), colorToCss(other.color))}`;
    })
    .join(', ');
}

function fontToCss(value: readonly string[] | string): string {
  const generic = /^(?:-apple-system|system-ui|ui-[a-z-]+|sans-serif|serif|monospace|BlinkMacSystemFont)$/;
  return [value]
    .flat()
    .map((family) => (generic.test(family) ? family : `"${family}"`))
    .join(', ');
}

/** One CSS value for a token in both schemes. */
function tokenToCss(light: TokenNormalized, dark: TokenNormalized): string {
  if (light.$type !== dark.$type) throw new Error(`is ${light.$type} in light and ${dark.$type} in dark`);
  if (light.$type === 'color') {
    return pair(colorToCss(light.$value as ColorValue), colorToCss(dark.$value as ColorValue));
  }
  if (light.$type === 'shadow') {
    return shadowToCss(light.$value as unknown as ShadowLayer[], dark.$value as unknown as ShadowLayer[]);
  }
  if (JSON.stringify(light.$value) !== JSON.stringify(dark.$value)) {
    throw new Error(`only colours may differ between light and dark, and this is a ${light.$type}`);
  }
  switch (light.$type) {
    case 'dimension':
      return size(light.$value);
    case 'duration':
      return `${light.$value.value}${light.$value.unit}`;
    case 'fontWeight':
      return String(light.$value);
    case 'fontFamily':
      return fontToCss(light.$value);
    case 'cubicBezier':
      return `cubic-bezier(${light.$value.join(', ')})`;
    default:
      throw new Error(`type ${light.$type} is not supported`);
  }
}

export interface LoadedTokens {
  design: string;
  /** Contexts per modifier, default first. */
  modifiers: ReadonlyMap<string, readonly string[]>;
  apply: (input: Record<string, string>) => TokenNormalizedSet;
}

export async function loadTokens(design: string, dir: string): Promise<LoadedTokens> {
  const file = path.join(dir, `${design}.resolver.json`);
  if (!existsSync(file)) throw new TokenError(design, [`${file} does not exist`]);
  // A wrong file name in a resolver is easy to miss, so all files in the folder must be used.
  const source = readFileSync(file, 'utf8');
  const unused = readdirSync(dir).filter((name) => name.endsWith('.tokens.json') && !source.includes(`"${name}"`));
  if (unused.length > 0) throw new TokenError(design, [`not used by the resolver: ${unused.join(', ')}`]);

  const logger = new Logger({ level: 'error' });
  const config = defineConfig({ tokens: [file] }, { cwd: pathToFileURL(`${dir}/`), logger });
  const { resolver } = await parse([{ filename: pathToFileURL(file), src: source }], {
    config,
    logger,
    skipLint: true,
    req: async (url) => readFileSync(url, 'utf8'),
  });
  const { modifiers = {} } = JSON.parse(source) as {
    modifiers?: Record<string, { default?: string; contexts: Record<string, unknown> }>;
  };
  const contexts = new Map(
    Object.entries(modifiers).map(([name, modifier]) => {
      const all = Object.keys(modifier.contexts);
      const first = modifier.default ?? all[0]!;
      return [name, [first, ...all.filter((context) => context !== first)]] as const;
    }),
  );
  return { design, modifiers: contexts, apply: (input) => resolver.apply(input) };
}

const variable = (id: string): string => `--${id.replaceAll('.', '-')}`;

/** Every declaration for one set of modifiers, light and dark already joined. */
export function declarations(tokens: LoadedTokens, input: Record<string, string>): Map<string, string> {
  const [light, dark] = schemes.map((scheme) => tokens.apply({ ...input, scheme })) as [
    TokenNormalizedSet,
    TokenNormalizedSet,
  ];
  const problems: string[] = [];
  const result = new Map<string, string>();
  for (const id of new Set([...Object.keys(light), ...Object.keys(dark)])) {
    const inLight = light[id];
    const inDark = dark[id];
    if (!inLight || !inDark) {
      problems.push(`${id} exists only in ${inLight ? 'light' : 'dark'}`);
      continue;
    }
    try {
      result.set(variable(id), tokenToCss(inLight, inDark));
    } catch (error) {
      problems.push(`${id}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (problems.length > 0) throw new TokenError(tokens.design, problems);
  return result;
}

function checkContract(tokens: LoadedTokens): void {
  const problems: string[] = [];
  const contract: Record<string, TokenType> = publicTokens;
  const schemeContexts = tokens.modifiers.get('scheme') ?? [];
  if (!schemes.every((scheme) => schemeContexts.includes(scheme))) {
    throw new TokenError(tokens.design, ['the resolver needs a modifier "scheme" with the contexts light and dark']);
  }
  const defined = tokens.apply({ scheme: 'light' });
  const typeByName = new Map(Object.entries(defined).map(([id, token]) => [variable(id), token.$type]));
  for (const [name, type] of Object.entries(contract)) {
    const found = typeByName.get(`--ui-${name}`);
    if (!found) problems.push(`missing --ui-${name} (${type})`);
    else if (found !== type) problems.push(`--ui-${name} must be a ${type} and is a ${found}`);
  }
  const prefixes = new Set<string>();
  for (const id of Object.keys(defined)) {
    const [prefix = ''] = id.split('.');
    if (prefix !== 'ui') prefixes.add(prefix);
    else if (!(variable(id).slice('--ui-'.length) in contract)) {
      problems.push(`${variable(id)} is not in the public contract. Make it private, or add it to every design`);
    }
  }
  if (prefixes.size > 1) problems.push(`more than one private prefix: ${[...prefixes].join(', ')}`);
  if (problems.length > 0) throw new TokenError(tokens.design, problems);
}

function block(selector: string, lines: readonly string[], media?: string): string {
  const indent = media ? '    ' : '  ';
  const rule = `${indent}${selector} {\n${lines.map((line) => `${indent}  ${line};`).join('\n')}\n${indent}}`;
  return media ? `  @media ${media} {\n${rule}\n  }` : rule;
}

/** Part of black in the hover and press colour of a local accent. The contrast check uses the same numbers. */
export const accentDarkening = { hover: 0.08, active: 0.16 } as const;

const darker = (color: string, share: number): string =>
  `color-mix(in oklab, ${color} ${Math.round((1 - share) * 100)}%, black)`;

/** A local accent replaces the whole accent group with one category. Same names in every design. */
function accentBlocks(selector: string): string[] {
  const blocks = categoryNames.map((name) => {
    const category = (part: string): string => `var(--ui-color-${name}-${part})`;
    return block(`${selector}:where([data-accent='${name}'])`, [
      `--ui-color-accent: ${category('fill')}`,
      `--ui-color-accent-hover: ${darker(category('fill'), accentDarkening.hover)}`,
      `--ui-color-accent-active: ${darker(category('fill'), accentDarkening.active)}`,
      `--ui-color-on-accent: ${category('on-fill')}`,
      `--ui-color-accent-text: ${category('text')}`,
      `--ui-color-accent-tint: ${category('muted')}`,
      // Not `line`: that one only has 3:1 on `surface`, and a focus ring can be anywhere.
      `--ui-color-focus: ${category('text')}`,
      `--ui-color-selection-focused: ${category('fill')}`,
      `--ui-color-on-selection-focused: ${category('on-fill')}`,
      `--ui-color-selection-cell: ${category('line')}`,
    ]);
  });
  // A finger does not hover: after a tap `:hover` stays on until the next one.
  const touch = block(
    `${selector}:where([data-accent]:not([data-accent='default']))`,
    ['--ui-color-accent-hover: var(--ui-color-accent)'],
    '(pointer: coarse)',
  );
  return [...blocks, touch];
}

/** The modifiers of a design in the order of their blocks, so that a later one wins. `scheme` has no block. */
function modifiersInOrder(tokens: LoadedTokens): string[] {
  const known = Object.keys(sharedModifiers);
  const own = [...tokens.modifiers.keys()].filter((name) => name !== 'scheme' && !known.includes(name));
  return [...own, ...known.filter((name) => tokens.modifiers.has(name))];
}

/**
 * The declarations that one modifier changes. This is what its block has. It also has a value that is the normal one when
 * a block before it has another: 44 px on touch is no change of 44 px, but it is one of the 32 px of `compact`.
 */
function changesOf(tokens: LoadedTokens, modifier: string, context: string): [name: string, value: string][] {
  const order = modifiersInOrder(tokens);
  const before = order
    .slice(0, order.indexOf(modifier))
    .flatMap((earlier) => (tokens.modifiers.get(earlier)?.slice(1) ?? []).map((other) => ({ [earlier]: other })));
  const comparisons = [{}, ...before].map((situation) => ({
    without: declarations(tokens, situation),
    along: declarations(tokens, { ...situation, [modifier]: context }),
  }));
  return [...declarations(tokens, { [modifier]: context })].filter(([name]) =>
    comparisons.some(({ without, along }) => without.get(name) !== along.get(name)),
  );
}

/** Every context that is not the default, with the ids of the tokens in its block, in the order of the blocks. */
export function modifierBlocks(
  tokens: LoadedTokens,
): { name: string; modifier: string; context: string; changes: ReadonlySet<string> }[] {
  const ids = new Map(Object.keys(tokens.apply({ scheme: 'light' })).map((id) => [variable(id), id]));
  return modifiersInOrder(tokens).flatMap((modifier) =>
    (tokens.modifiers.get(modifier)?.slice(1) ?? []).map((context) => ({
      name: `${modifier}=${context}`,
      modifier,
      context,
      changes: new Set(changesOf(tokens, modifier, context).map(([name]) => ids.get(name)!)),
    })),
  );
}

/** Touch wins from density, so a size that is smaller there would make a page with more room shrink on a tablet. */
function checkTouchSizes(tokens: LoadedTokens): void {
  const touch = new Map(
    (tokens.modifiers.get('pointer')?.slice(1) ?? []).flatMap((context) => changesOf(tokens, 'pointer', context)),
  );
  const problems = (tokens.modifiers.get('density')?.slice(1) ?? []).flatMap((density) =>
    changesOf(tokens, 'density', density).flatMap(([name, value]) => {
      const onTouch = touch.get(name);
      return onTouch?.endsWith('px') && Number.parseFloat(onTouch) < Number.parseFloat(value)
        ? [
            `${name} is ${onTouch} on touch and ${value} in the density "${density}". Touch wins, so it must not be smaller`,
          ]
        : [];
    }),
  );
  if (problems.length > 0) throw new TokenError(tokens.design, problems);
}

/** Returns the complete `tokens.css` of a design, or throws a `TokenError` that lists every problem. */
export async function buildTokensCss(design: string, dir: string): Promise<string> {
  const tokens = await loadTokens(design, dir);
  checkContract(tokens);

  const selector = `[data-design='${design}']`;
  const base = declarations(tokens, {});
  const privatePrefix = [...base.keys()].find((name) => !name.startsWith('--ui-'))?.split('-')[2] ?? design;
  const early: string[] = [];
  const late: string[] = [];

  checkTouchSizes(tokens);
  for (const modifier of modifiersInOrder(tokens)) {
    for (const context of tokens.modifiers.get(modifier)?.slice(1) ?? []) {
      const changed = changesOf(tokens, modifier, context);
      if (changed.length === 0) {
        throw new TokenError(design, [`"${context}" of the modifier "${modifier}" changes nothing`]);
      }
      const lines = changed.map(([name, value]) => `${name}: ${value}`);
      const targets = sharedModifiers[modifier]?.(selector, context) ?? [
        { selector: `${selector}:where([data-${privatePrefix}-${modifier}='${context}'])` },
      ];
      const output = lateModifiers.has(modifier) ? late : early;
      for (const target of targets) output.push(block(target.selector, lines, target.media));
    }
  }

  return [
    `/* Generated by "pnpm gen" from tokens/${design}.resolver.json. Do not edit. */`,
    '@layer theme, base, components, utilities;',
    '',
    '@layer theme {',
    [
      block(
        selector,
        [...base].map(([name, value]) => `${name}: ${value}`),
      ),
      ...early,
      ...accentBlocks(selector),
      ...late,
    ].join('\n\n'),
    '}',
    '',
  ].join('\n');
}
