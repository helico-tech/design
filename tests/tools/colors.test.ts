import { rawColorInCode, rawColorInCss } from '@helico-tech/design-build/colors';
import { contrastRatio, mixWithBlack, oklchToSrgb } from '@helico-tech/design-build/contrast';
import { colorToCss } from '@helico-tech/design-build/tokens';
import { describe, expect, test } from 'vitest';

describe('raw colours', () => {
  test.each(['#fff', '1px solid #a1b2c3d4', 'rgb(0 0 0 / 10%)', 'white', 'light-dark(var(--a), var(--b))'])(
    'finds one in the CSS value %s',
    (value) => expect(rawColorInCss(value)).toBeDefined(),
  );

  test.each([
    'var(--ui-color-orange-fill)',
    'color-mix(in oklab, var(--ui-color-text) 20%, transparent)',
    'currentColor',
    'CanvasText',
    '"red"',
    'url(#white-1)',
  ])('leaves the CSS value %s alone', (value) => expect(rawColorInCss(value)).toBeUndefined());

  test('finds one in code, but not an anchor, a word or a comment', () => {
    expect(rawColorInCode("const a = '#ff0000';")).toBe("'#ff0000'");
    expect(rawColorInCode('const a = `rgb(${red} 0 0)`;')).toBeDefined();
    expect(rawColorInCode("const a = 'orange'; // '#ff0000'\nconst b = '#cafe-menu';")).toBeUndefined();
  });
});

describe('contrast', () => {
  const near = (color: readonly number[], expected: readonly number[]): void =>
    color.forEach((part, index) => expect(part).toBeCloseTo(expected[index] ?? Number.NaN, 2));

  test('knows the numbers of the standard', () => {
    expect(contrastRatio([0, 0, 0], [1, 1, 1])).toBeCloseTo(21, 5);
    // #767676 is the lightest gray that passes on white.
    expect(contrastRatio([118 / 255, 118 / 255, 118 / 255], [1, 1, 1])).toBeCloseTo(4.54, 2);
  });

  test('converts OKLCH as browsers do', () => {
    near(oklchToSrgb([1, 0, 0]), [1, 1, 1]);
    near(oklchToSrgb([0.62796, 0.25768, 29.234]), [1, 0, 0]);
    near(oklchToSrgb([0.45201, 0.31321, 264.052]), [0, 0, 1]);
  });

  test('mixes with black as color-mix does', () => {
    near(mixWithBlack([1, 1, 1], 0), [1, 1, 1]);
    near(mixWithBlack([1, 1, 1], 1), [0, 0, 0]);
    near(mixWithBlack([1, 0, 0], 0.5), oklchToSrgb([0.31398, 0.12884, 29.234]));
  });
});

test('colorToCss writes hex, rgb with alpha, and oklch, and refuses the rest', () => {
  expect(colorToCss({ colorSpace: 'srgb', components: [1, 0, 0.5] })).toBe('#ff0080');
  expect(colorToCss({ colorSpace: 'srgb', components: [0, 0, 0], alpha: 0.0512 })).toBe('rgb(0 0 0 / 0.051)');
  expect(colorToCss({ colorSpace: 'oklch', components: [0.5, 0.1, 'none'] })).toBe('oklch(0.5 0.1 0)');
  expect(() => colorToCss({ colorSpace: 'display-p3', components: [1, 0, 0] })).toThrow('not supported');
});
