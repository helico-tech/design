import { type CategoryName, categoryNames } from '../../../packages/ui/src/design/tokens.ts';

/**
 * Colours that stand for data, for people who see all colours and for people who do not. A pair of text and ground says
 * nothing about this: orange and teal both have 3:1 on white, and may still look the same.
 *
 * Distances are Euclidean in OKLab, times 100. Colour blindness is simulated after Machado, Oliveira and Fernandes (2009),
 * complete. The limits belong to that model.
 */

export type Rgb = readonly [red: number, green: number, blue: number];

const decode = (value: number): number => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);

function toOklab([red, green, blue]: Rgb): Rgb {
  const l = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const m = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const s = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

const same: readonly Rgb[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
/** From linear sRGB to what is left of it. */
const eyes: Readonly<Record<string, readonly Rgb[]>> = {
  'with all colours': same,
  'without red': [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  'without green': [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
};

const labFor = (color: Rgb, eye: readonly Rgb[]): Rgb => {
  const linear = color.map(decode);
  const seen = eye.map((row) =>
    Math.min(
      1,
      Math.max(
        0,
        row.reduce((sum, share, index) => sum + share * linear[index]!, 0),
      ),
    ),
  );
  return toOklab(seen as unknown as Rgb);
};

/** How far two colours are from each other for these eyes. Below 8 many people take them for the same. */
export function colorDistance(a: Rgb, b: Rgb, eye: keyof typeof eyes = 'with all colours'): number {
  const [first, second] = [labFor(a, eyes[eye]!), labFor(b, eyes[eye]!)];
  return 100 * Math.hypot(...first.map((part, index) => part - second[index]!));
}
const lightness = (color: Rgb): number => labFor(color, same)[0];

/** Charts take these from the front, so only neighbours touch. The rest of a long list is "Other", in gray. */
const chartColors: readonly CategoryName[] = categoryNames.slice(0, 6);
const minimum = { blind: 8, all: 15, step: 0.06 } as const;

/** One message per mistake. `colorOf` gives a public token without `ui.color.`. */
export function checkDataColors(colorOf: (name: string) => Rgb): string[] {
  const problems: string[] = [];
  const pairs = chartColors.flatMap((name, index) => {
    const next = chartColors[index + 1];
    return next ? [[name, next] as const] : [];
  });
  for (const [first, second] of pairs) {
    for (const eye of Object.keys(eyes)) {
      const distance = colorDistance(colorOf(`${first}-line`), colorOf(`${second}-line`), eye);
      const least = eyes[eye] === same ? minimum.all : minimum.blind;
      if (distance < least) {
        problems.push(
          `ui.color.${first}-line and ui.color.${second}-line are ${distance.toFixed(1)} apart ${eye}, need ${least}`,
        );
      }
    }
  }

  /** All steps go one way, or a map would show a hill where there is a valley, also when it is printed in grey. */
  const checkSteps = (name: string, steps: readonly number[]): void => {
    const heights = steps.map((step) => lightness(colorOf(`${name}-${step}`)));
    const sign = Math.sign(heights.at(-1)! - heights[0]!);
    for (const [index, step] of steps.slice(1).entries()) {
      const rise = sign * (heights[index + 1]! - heights[index]!);
      if (rise < minimum.step) {
        problems.push(
          `ui.color.${name}-${steps[index]} and ${step} differ ${rise.toFixed(3)} in lightness, need ${minimum.step}`,
        );
      }
    }
  };
  checkSteps('sequential', [1, 2, 3, 4, 5, 6]);
  // Two ways from the middle.
  checkSteps('diverging', [4, 3, 2, 1]);
  checkSteps('diverging', [4, 5, 6, 7]);
  for (const step of [1, 2, 3]) {
    for (const eye of Object.keys(eyes)) {
      const distance = colorDistance(colorOf(`diverging-${step}`), colorOf(`diverging-${8 - step}`), eye);
      if (distance < minimum.blind) {
        problems.push(
          `ui.color.diverging-${step} and ${8 - step} are ${distance.toFixed(1)} apart ${eye}, need ${minimum.blind}`,
        );
      }
    }
  }
  return problems;
}
