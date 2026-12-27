import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { TokenNormalizedSet } from '@terrazzo/parser';
import { categoryNames } from '../../../packages/ui/src/design/tokens.ts';
import { checkDataColors } from './data-colors.ts';
import type { DesignPackage } from './paths.ts';
import { accentDarkening, loadTokens, modifierBlocks } from './tokens.ts';

/**
 * Contrast of every pair of tokens that components may put on each other, in every design, scheme and modifier, and in
 * every two modifiers together.
 * 4.5:1 for text and 3:1 for focus rings and chart lines (WCAG 2.2 AA). `data-colors.ts` looks at the colours of data next
 * to each other.
 */

interface Pair {
  text: string;
  /** From back to front. A see-through ground needs the surface below it. */
  grounds: readonly string[];
  /** Part of black mixed into the last ground, for the hover and press colour of a local accent. */
  darken?: number;
  minimum: number;
}

const surfaces = ['canvas', 'surface', 'raised', 'sunken', 'overlay', 'chrome', 'sidebar'];
const textColors = ['text', 'text-secondary', 'link', 'accent-text', 'brand-text'];
const statuses = ['success', 'warning', 'danger', 'info'];

function publicPairs(): Pair[] {
  const pairs: Pair[] = [];
  const add = (text: string, grounds: readonly string[], minimum = 4.5): void => {
    pairs.push({ text: `ui.color.${text}`, grounds: grounds.map((ground) => `ui.color.${ground}`), minimum });
  };
  for (const surface of surfaces) {
    for (const color of textColors) add(color, [surface]);
    for (const status of statuses) add(`${status}-text`, [surface]);
    add('focus', [surface], 3);
  }
  for (const surface of ['canvas', 'surface', 'overlay']) add('text-placeholder', [surface]);
  for (const state of ['hover', 'active', 'selected']) {
    for (const surface of ['surface', 'sidebar']) {
      add('text', [surface, state]);
      add('text-secondary', [surface, state]);
    }
  }
  for (const group of ['accent', 'brand', ...statuses]) {
    add(`on-${group}`, [group]);
    for (const surface of ['surface', 'canvas']) add(`${group}-text`, [surface, `${group}-tint`]);
    add('text', ['surface', `${group}-tint`]);
  }
  add('on-accent', ['accent-hover']);
  add('on-accent', ['accent-active']);
  for (const look of ['focused', 'unfocused']) add(`on-selection-${look}`, ['surface', `selection-${look}`]);
  for (const category of categoryNames) {
    add(`${category}-on-fill`, [`${category}-fill`]);
    add(`${category}-text`, ['surface', `${category}-muted`]);
    add('text', ['surface', `${category}-muted`]);
    add(`${category}-line`, ['surface'], 3);
    // As a local accent a category is also the colour of links, focus rings and pressed buttons, on every surface.
    for (const surface of surfaces) add(`${category}-text`, [surface]);
    for (const darken of Object.values(accentDarkening)) {
      pairs.push({
        text: `ui.color.${category}-on-fill`,
        grounds: [`ui.color.${category}-fill`],
        darken,
        minimum: 4.5,
      });
    }
  }
  // A number may stand on every step of a scale, and each step must be seen on the page.
  for (const [scale, steps] of [
    ['sequential', 6],
    ['diverging', 7],
  ] as const) {
    for (let step = 1; step <= steps; step += 1) {
      add(`on-${scale}-${step}`, [`${scale}-${step}`]);
      add(`${scale}-${step}`, ['surface'], 1.1);
    }
  }
  return pairs;
}

/** `tokens/contrast.json` of a design: pairs of its private tokens, and modifiers that are weak on purpose. */
interface ContrastFile {
  pairs?: Pair[];
  /** `"modifier=context": "why"`. */
  exempt?: Record<string, string>;
}

type Rgb = readonly [red: number, green: number, blue: number];
interface Paint {
  rgb: Rgb;
  alpha: number;
}

const clamp = (value: number): number => Math.min(1, Math.max(0, value));
const encode = (value: number): number => (value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055);
const decode = (value: number): number => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);

const lmsToSrgb = (l: number, m: number, s: number): Rgb => [
  encode(clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)),
  encode(clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)),
  encode(clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)),
];

/** Gamma-encoded sRGB from OKLCH, after Björn Ottosson. Colours outside sRGB are cut per channel, as browsers do. */
export function oklchToSrgb([lightness, chroma, hue]: Rgb): Rgb {
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return lmsToSrgb(l, m, s);
}

/** `color-mix(in oklab, <color>, black <share>)`: black is zero on all three axes. */
export function mixWithBlack(color: Rgb, share: number): Rgb {
  const [red, green, blue] = color.map(decode) as unknown as Rgb;
  const l = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue) * (1 - share);
  const m = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue) * (1 - share);
  const s = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue) * (1 - share);
  return lmsToSrgb(l ** 3, m ** 3, s ** 3);
}

function paintOf(tokens: TokenNormalizedSet, id: string): Paint {
  const token = tokens[id];
  if (token?.$type !== 'color') throw new Error(`"${id}" is not a colour token`);
  const { colorSpace, components, alpha } = token.$value;
  const [first = 0, second = 0, third = 0] = components.map((part) => part ?? 0);
  const parts: Rgb = [first, second, third];
  return { rgb: colorSpace === 'oklch' ? oklchToSrgb(parts) : parts, alpha: alpha ?? 1 };
}

const over = (ground: Rgb, { rgb, alpha }: Paint): Rgb =>
  rgb.map((part, index) => part * alpha + ground[index]! * (1 - alpha)) as unknown as Rgb;

const luminance = ([red, green, blue]: Rgb): number =>
  0.2126 * decode(red) + 0.7152 * decode(green) + 0.0722 * decode(blue);

export function contrastRatio(a: Rgb, b: Rgb): number {
  const [light, dark] = [luminance(a), luminance(b)].toSorted((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** One message per pair that is too weak. */
export async function checkContrast({ id, dir }: DesignPackage): Promise<{ problems: string[]; checked: number }> {
  const tokens = await loadTokens(id, path.join(dir, 'tokens'));
  const file = path.join(dir, 'tokens/contrast.json');
  const own = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as ContrastFile) : {};
  const pairs = [...publicPairs(), ...(own.pairs ?? [])];
  const problems: string[] = [];

  const blocks = modifierBlocks(tokens);
  const names = new Set(blocks.map(({ name }) => name));
  const checkedBlocks = blocks.filter(({ name }) => !own.exempt?.[name]);
  // One alone comes first: a pair that is weak anyway is then reported in the simplest situation.
  const situations = [
    [],
    ...checkedBlocks.map((block) => [block]),
    ...checkedBlocks.flatMap((block, index) =>
      checkedBlocks.slice(index + 1).flatMap((later) => (later.modifier === block.modifier ? [] : [[block, later]])),
    ),
  ];
  for (const name of Object.keys(own.exempt ?? {})) {
    if (!names.has(name)) problems.push(`tokens/contrast.json: there is no "${name}" to exempt`);
  }

  let checked = 0;
  // Most modifiers change no colour. A pair that is weak anyway is reported once and not for each of them.
  const reported = new Set<string>();
  for (const situation of situations) {
    for (const scheme of ['light', 'dark']) {
      // As the browser does it: the values of each block over the ones before, and not what the resolver would make of
      // two modifiers together.
      const values = { ...tokens.apply({ scheme }) };
      for (const { modifier, context, changes } of situation) {
        const changed = tokens.apply({ [modifier]: context, scheme });
        for (const token of changes) values[token] = changed[token]!;
      }
      const where = [scheme, ...situation.map(({ name }) => name)];
      for (const problem of checkDataColors((name) => paintOf(values, `ui.color.${name}`).rgb)) {
        if (!reported.has(scheme + problem)) problems.push(`${where.join(', ')}: ${problem}`);
        reported.add(scheme + problem);
      }
      for (const { text, grounds, minimum, darken = 0 } of pairs) {
        checked += 1;
        const [back, ...rest] = grounds.map((ground) => paintOf(values, ground));
        if (back?.alpha !== 1) {
          problems.push(`${where.join(', ')}: "${grounds[0]}" is see-through and needs a surface before it`);
          continue;
        }
        const ground = mixWithBlack(rest.reduce<Rgb>(over, back.rgb), darken);
        const ratio = contrastRatio(ground, over(ground, paintOf(values, text)));
        if (ratio < minimum) {
          const on = grounds.join(' + ') + (darken > 0 ? ` with ${darken * 100}% black` : '');
          const problem = `${text} on ${on} is ${ratio.toFixed(2)}, needs ${minimum}`;
          if (!reported.has(scheme + problem)) problems.push(`${where.join(', ')}: ${problem}`);
          reported.add(scheme + problem);
        }
      }
    }
  }
  return { problems, checked };
}
