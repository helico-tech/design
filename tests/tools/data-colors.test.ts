import { checkDataColors, colorDistance, type Rgb } from '@helico-tech/design-build/data-colors';
import { expect, test } from 'vitest';

const [red, green, white, black]: Rgb[] = [
  [0.8, 0.2, 0.1],
  [0.4, 0.5, 0.1],
  [1, 1, 1],
  [0, 0, 0],
];

test('knows that red and green are far apart for most people and close for some', () => {
  expect(colorDistance(white!, black!)).toBeCloseTo(100, 0);
  expect(colorDistance(red!, red!, 'without green')).toBe(0);
  const all = colorDistance(red!, green!);
  expect(all).toBeGreaterThan(15);
  expect(colorDistance(red!, green!, 'without green')).toBeLessThan(all / 2);
});

test('names the colours of lines that people without red take for the same, and not in general', () => {
  const lines: Record<string, Rgb> = { 'blue-line': red!, 'orange-line': green! };
  const grey = (value: number): Rgb => [value, value, value];
  const problems = checkDataColors((name) => lines[name] ?? grey(0.5));
  expect(problems).toContainEqual(expect.stringMatching(/blue-line and ui\.color\.orange-line .* without green/));
  expect(problems).not.toContainEqual(expect.stringMatching(/blue-line and ui\.color\.orange-line .* all colours/));
});
