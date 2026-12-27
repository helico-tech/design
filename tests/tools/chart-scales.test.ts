import { describe, expect, test } from 'vitest';
import { type ChartAxis, makeScale, type ScaleOptions } from '../../packages/ui/src/chart-frame/scales.ts';

const make = (axis: ChartAxis, options: Partial<ScaleOptions> = {}): ReturnType<typeof makeScale> =>
  makeScale(axis, { size: 300, reversed: false, room: 40, locale: 'en-US', timeZone: 'UTC', ...options });
const labels = (axis: ChartAxis, options?: Partial<ScaleOptions>): string[] =>
  make(axis, options).ticks.map(({ label }) => label);

describe('the axis of numbers', () => {
  test('large numbers are short, and two ticks never say the same', () => {
    expect(labels({ type: 'number', min: 0, max: 60_000 })).toContain('20K');
    for (const [min, max] of [
      [12_000, 14_000],
      [1_250_000, 1_260_000],
      [0, 0.004],
    ] as const) {
      const all = labels({ type: 'number', min, max });
      expect(new Set(all).size, all.join(' ')).toBe(all.length);
    }
    expect(labels({ type: 'number', min: 12_000, max: 14_000 }, { size: 200 })).toContain('12.5K');
  });

  test('the format of the app stays, with more digits only where it needs them', () => {
    const percent = { style: 'percent' } as const;
    expect(labels({ type: 'number', min: 0, max: 1, format: percent }, { size: 200 })).toContain('20%');
    const small = labels({ type: 'number', min: 0, max: 0.02, format: percent }, { size: 200 });
    expect(new Set(small).size, small.join(' ')).toBe(small.length);
    const euros = { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 } as const;
    expect(labels({ type: 'number', min: 0, max: 0.01, format: euros }).length).toBeGreaterThan(1);
  });

  test('counts have no tick at a half', () => {
    expect(labels({ type: 'number', min: 0, max: 1, whole: true })).toEqual(['0', '1']);
    expect(labels({ type: 'number', min: 0, max: 1 })).toContain('0.4');
  });

  test('all the same value still has an axis with a length', () => {
    for (const value of [0, 5, -5]) {
      const { min, max } = make({ type: 'number', min: value, max: value });
      expect(max).toBeGreaterThan(min);
      expect(value).toBeGreaterThanOrEqual(min);
      expect(value).toBeLessThanOrEqual(max);
    }
  });

  test('keeps room for words after the last mark, and not in a chart that is too small for them', () => {
    const wide = make({ type: 'number', min: 0, max: 100, pad: [0, 60] });
    expect(wide.min).toBe(0);
    expect(300 - wide.at(100)).toBeGreaterThanOrEqual(60);
    const both = make({ type: 'number', min: -50, max: 100, pad: [30, 60] });
    expect(both.at(-50)).toBeGreaterThanOrEqual(25);
    expect(300 - both.at(100)).toBeGreaterThanOrEqual(50);
    expect(make({ type: 'number', min: 0, max: 100, pad: [0, 60] }, { size: 80 }).max).toBe(100);
  });

  test('begins and ends just there when it must, and round when not', () => {
    expect(make({ type: 'number', min: 3, max: 97, exact: true })).toMatchObject({ min: 3, max: 97 });
    expect(make({ type: 'number', min: 3, max: 97 })).toMatchObject({ min: 0, max: 100 });
  });
});

test('one moment has a place', () => {
  const scale = make({ type: 'time', from: 1000, to: 1000 });
  expect(scale.at(1000)).toBe(0);
  expect(Number.isFinite(scale.invert(50))).toBe(true);
});

test('names leave each other room, and stand in the middle of their own', () => {
  const names = ['a', 'b', 'c', 'd', 'e', 'f'];
  expect(labels({ type: 'band', names })).toEqual(names);
  expect(labels({ type: 'band', names }, { room: 90 })).toEqual(['a', 'c', 'e']);
  const mirrored = make({ type: 'band', names }, { reversed: true });
  expect(mirrored.at(0)).toBe(275);
  expect(mirrored.invert(275)).toBeCloseTo(0);
});
