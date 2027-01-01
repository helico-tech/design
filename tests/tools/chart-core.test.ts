import { readFileSync } from 'node:fs';
import path from 'node:path';
import { closure } from '../../tools/registry/src/sources.ts';
import { describe, expect, test } from 'vitest';
import { curvePoints } from '../../packages/ui/src/chart-frame/curve.ts';
import { makeScale } from '../../packages/ui/src/chart-frame/scales.ts';
import { timeName, timeTicks } from '../../packages/ui/src/chart-frame/time-ticks.ts';
import { extentOf, lineBreak, nearestTo, pickPoints, piecesOf } from '../../packages/ui/src/core/chart/reduce.ts';
import { seriesColorOf } from '../../packages/ui/src/core/chart/series.ts';
import { stackValues } from '../../packages/ui/src/core/chart/stack.ts';
import { stepEdges, stepFor } from '../../packages/ui/src/core/chart/steps.ts';
import { arcPoints, foldSlices, sliceAt, sliceEnds } from '../../packages/ui/src/pie-chart/arcs.ts';
import { createTimeBuffer } from '../../packages/ui/src/time-series-chart/time-buffer.ts';

const upTo = (count: number): number[] => Array.from({ length: count }, (_, index) => index);

describe('points of a line', () => {
  test('all of them stay when there are few', () => {
    expect(pickPoints(upTo(5), [3, 1, 4, 1, 5], { from: 0, to: 4, columns: 100 })).toEqual([0, 1, 2, 3, 4]);
  });

  test('of many, each column keeps its lowest and its highest', () => {
    const values = upTo(10_000).map((index) => Math.sin(index / 50));
    values[4321] = 99;
    values[7777] = -99;
    const picked = pickPoints(upTo(10_000), values, { from: 0, to: 9999, columns: 200 });
    expect(picked.length).toBeLessThanOrEqual(200 * 4 + 4);
    expect(picked).toContain(4321);
    expect(picked).toContain(7777);
    expect(picked).toEqual([...new Set(picked)].toSorted((one, other) => one - other));
    // The same ends of the scale as with all points, in every column.
    for (let column = 0; column < 200; column += 1) {
      const inside = (index: number): boolean => Math.floor((index * 200) / 9999) === column;
      const own = upTo(10_000).filter(inside);
      expect(extentOf(picked.filter(inside).map((index) => values[index]!))).toEqual(
        extentOf(own.map((index) => values[index]!)),
      );
    }
  });

  test('a gap is a gap, whatever stands there, and is never zero', () => {
    const values = [1, 2, null, 4, Number.NaN, 6, 7];
    const picked = pickPoints(upTo(7), values, { from: 0, to: 6, columns: 100 });
    expect(picked).toEqual([0, 1, lineBreak, 3, lineBreak, 5, 6]);
    expect(piecesOf(picked)).toEqual([[0, 1], [3], [5, 6]]);
    // Also at the ends, and with nothing at all.
    expect(piecesOf(pickPoints(upTo(3), [null, 1, null], { from: 0, to: 2, columns: 9 }))).toEqual([[1]]);
    expect(pickPoints(upTo(3), [null, null, null], { from: 0, to: 2, columns: 9 })).toEqual([]);
    expect(pickPoints([], [], { from: 0, to: 2, columns: 9 })).toEqual([]);
  });

  test('a gap stays when many points become few', () => {
    const values = upTo(1000).map((index) => (index >= 400 && index < 600 ? null : 1));
    const pieces = piecesOf(pickPoints(upTo(1000), values, { from: 0, to: 999, columns: 10 }));
    expect(pieces.map((piece) => [piece[0], piece.at(-1)])).toEqual([
      [0, 399],
      [600, 999],
    ]);
  });

  test('a time that is missing in the list is a gap too', () => {
    const picked = pickPoints([0, 1, 2, 7, 8], [1, 1, 1, 1, 1], { from: 0, to: 8, columns: 100, maxStep: 1.5 });
    expect(piecesOf(picked)).toEqual([
      [0, 1, 2],
      [3, 4],
    ]);
  });

  test('one more point at both sides, so that a line goes on to the edge', () => {
    expect(pickPoints(upTo(10), upTo(10), { from: 3.5, to: 5.5, columns: 100 })).toEqual([3, 4, 5, 6]);
  });

  test('the nearest one', () => {
    expect([-5, 0.4, 0.6, 99].map((x) => nearestTo([0, 1, 2], x))).toEqual([0, 0, 1, 2]);
    expect(nearestTo([], 1)).toBeNull();
  });
});

describe('values on each other', () => {
  test('what is below zero goes down, and what is missing moves nothing', () => {
    const [first, second, third] = stackValues([
      [1, -2, null],
      [3, 4, 5],
      [-1, -1, 2],
    ]);
    expect([...first!.to]).toEqual([1, -2, Number.NaN]);
    expect([...second!.from]).toEqual([1, 0, 0]);
    expect([...second!.to]).toEqual([4, 4, 5]);
    expect([...third!.from]).toEqual([0, -2, 5]);
    expect([...third!.to]).toEqual([-1, -3, 7]);
  });
});

describe('steps of a colour', () => {
  test('the ends are in it, and what is outside has the last colour', () => {
    const range = { min: 0, max: 60 };
    expect([0, 9.9, 10, 59, 60, 80, -5].map((value) => stepFor(value, 'sequential', range))).toEqual([
      1, 1, 2, 6, 6, 6, 1,
    ]);
    expect(stepFor(null, 'sequential', range)).toBeNull();
    expect(stepFor(Number.NaN, 'sequential', range)).toBeNull();
  });

  test('two sides have the same length, so the same colour is as much', () => {
    const range = { min: -10, max: 70 };
    expect(stepEdges('diverging', range).at(0)).toBe(-70);
    expect(stepFor(0, 'diverging', range)).toBe(4);
    expect(stepFor(-10, 'diverging', range)).toBe(4);
    expect(stepFor(70, 'diverging', range)).toBe(7);
  });

  test('all the same still has a colour', () => {
    expect(stepFor(5, 'sequential', { min: 5, max: 5 })).toBe(1);
    expect(stepFor(0, 'diverging', { min: 0, max: 0 })).toBe(4);
  });
});

test('a series has the colour of its place, and what comes after six is gray', () => {
  expect([0, 1, 5, 6, 20].map((index) => seriesColorOf(index))).toEqual(['blue', 'orange', 'pink', 'gray', 'gray']);
  expect(seriesColorOf(0, 'danger')).toBe('danger');
});

describe('times', () => {
  const zone = 'Europe/Amsterdam';
  const labels = (from: string, to: string, count = 8, timeZone = zone): string[] =>
    timeTicks(Date.parse(from), Date.parse(to), count, 'en-GB', timeZone).map(({ label }) => label);

  test('midnight is midnight in the zone of the page', () => {
    expect(labels('2026-12-26T10:00Z', '2026-12-27T10:00Z')).toEqual([
      '12:00',
      '15:00',
      '18:00',
      '21:00',
      '27 Dec',
      '03:00',
      '06:00',
      '09:00',
    ]);
    // Half an hour beside all others.
    expect(labels('2026-12-26T18:00Z', '2026-12-26T21:00Z', 3, 'Asia/Kolkata')).toEqual(['27 Dec', '01:00', '02:00']);
  });

  test('stay round on the day that the clocks change', () => {
    // At 02:00 it becomes 03:00.
    expect(labels('2026-03-28T23:00Z', '2026-03-29T22:00Z')).toEqual([
      '29 Mar',
      '03:00',
      '06:00',
      '09:00',
      '12:00',
      '15:00',
      '18:00',
      '21:00',
      '30 Mar',
    ]);
    // At 03:00 it becomes 02:00 again.
    const back = timeTicks(Date.parse('2026-10-24T22:00Z'), Date.parse('2026-10-25T23:00Z'), 8, 'en-GB', zone);
    expect(back.map(({ label }) => label)).toContain('06:00');
    expect(new Set(back.map(({ value }) => value)).size).toBe(back.length);
  });

  test.each([
    ['2026-10-25T00:10Z', '2026-10-25T01:50Z', zone],
    ['2026-10-25T00:50Z', '2026-10-25T01:10Z', zone],
    ['2026-10-24T22:00Z', '2026-10-25T06:00Z', zone],
    // Here the clocks go back half an hour.
    ['2026-04-04T14:10Z', '2026-04-04T15:50Z', 'Australia/Lord_Howe'],
  ])('stand on the whole axis when the clocks go back: %s to %s', (from, to, timeZone) => {
    const [first, last] = [Date.parse(from), Date.parse(to)];
    const values = timeTicks(first, last, 8, 'en-GB', timeZone).map(({ value }) => value);
    const edges = [first, ...values, last];
    const gaps = edges.slice(1).map((value, index) => value - edges[index]!);
    expect(values.length).toBeLessThanOrEqual(16);
    expect(Math.min(...gaps.slice(1, -1))).toBeGreaterThan(0);
    expect(Math.max(...gaps) / (last - first)).toBeLessThan(0.3);
  });

  test('a value per day has no hour in the week that a day has 23 hours', () => {
    const first = Date.parse('2026-03-26T23:00Z');
    expect(timeName(first, (7 * 86_400_000 - 3_600_000) / 7, 'en-GB', zone)).toBe('Fri 27 Mar');
    expect(timeName(first, 82_800_000, 'en-GB', zone)).toBe('Fri 27 Mar');
    expect(timeName(first, 12 * 3_600_000, 'en-GB', zone)).toBe('Fri 27 Mar, 00:00');
  });

  test('go from seconds to years', () => {
    expect(labels('2026-12-27T09:00:00Z', '2026-12-27T09:01:00Z', 4)).toEqual([
      '10:00:00',
      '10:00:15',
      '10:00:30',
      '10:00:45',
      '10:01:00',
    ]);
    expect(labels('2025-06-01T00:00Z', '2027-04-01T00:00Z', 6)).toEqual([
      'Jul',
      'Oct',
      '2026',
      'Apr',
      'Jul',
      'Oct',
      '2027',
      'Apr',
    ]);
    expect(labels('2026-12-27T09:00Z', '2026-12-27T09:00Z')).toEqual([]);
  });

  test('a value per day has no hour', () => {
    const at = Date.parse('2026-12-27T09:00Z');
    expect(timeName(at, 86_400_000, 'en-GB', zone)).toBe('Sun 27 Dec');
    expect(timeName(at, 3_600_000, 'en-GB', zone)).toBe('Sun 27 Dec, 10:00');
  });
});

describe('scales', () => {
  const options = { size: 200, reversed: false, room: 40, locale: 'en', timeZone: 'UTC' };

  test('end at round numbers, and go the other way when the page does', () => {
    const scale = makeScale({ type: 'number', min: 3, max: 97 }, options);
    expect([scale.min, scale.max, scale.at(0), scale.at(100)]).toEqual([0, 100, 0, 200]);
    const mirrored = makeScale({ type: 'number', min: 3, max: 97 }, { ...options, reversed: true });
    expect([mirrored.at(0), mirrored.invert(200)]).toEqual([200, 0]);
  });

  test('all values the same, zero or nothing still give a scale', () => {
    for (const value of [0, 5, -5]) {
      const scale = makeScale({ type: 'number', min: value, max: value }, options);
      expect(scale.max).toBeGreaterThan(scale.min);
      expect(Number.isFinite(scale.at(value))).toBe(true);
    }
  });

  test('large numbers are short', () => {
    const ticks = makeScale({ type: 'number', min: 0, max: 40_000 }, options).ticks;
    expect(ticks.map(({ label }) => label)).toEqual(['0', '10K', '20K', '30K', '40K']);
  });

  test('names stand in the middle of their place, and some are left out without room', () => {
    const names = ['a', 'b', 'c', 'd'];
    const scale = makeScale({ type: 'band', names }, options);
    expect([scale.band, scale.at(0), scale.at(3)]).toEqual([50, 25, 175]);
    expect(makeScale({ type: 'band', names }, { ...options, room: 60 }).ticks.map(({ label }) => label)).toEqual([
      'a',
      'c',
    ]);
  });
});

test('a curve goes through its points and never above them', () => {
  const points = [
    [0, 0],
    [10, 5],
    [20, 100],
    [30, 100],
    [40, 3],
  ] as const;
  const curve = curvePoints(points, 'monotone');
  for (const [x, y] of points) expect(curve.some((at) => Math.hypot(at[0] - x, at[1] - y) < 1e-6)).toBe(true);
  expect(extentOf(curve.map(([, y]) => y))).toEqual([0, 100]);
  expect(curvePoints(points, 'linear')).toBe(points);
});

describe('a buffer', () => {
  test('keeps the last values, and an old picture does not change', () => {
    const buffer = createTimeBuffer({ series: ['a', 'b'], capacity: 3 });
    const tell: number[] = [];
    const stop = buffer.subscribe(() => tell.push(buffer.snapshot().times.length));
    buffer.append(1, { a: 10, b: null });
    const old = buffer.snapshot();
    expect(buffer.snapshot()).toBe(old);
    for (let time = 2; time <= 20; time += 1) buffer.append(time, { a: time * 10 });
    expect([...buffer.snapshot().times]).toEqual([18, 19, 20]);
    expect([...buffer.snapshot().values['a']!]).toEqual([180, 190, 200]);
    expect([...buffer.snapshot().values['b']!]).toEqual([Number.NaN, Number.NaN, Number.NaN]);
    expect([...old.times]).toEqual([1]);
    expect([...old.values['a']!]).toEqual([10]);
    expect(tell.slice(0, 4)).toEqual([1, 2, 3, 3]);
    stop();
    buffer.append(21, {});
    expect(tell).toHaveLength(20);
  });
});

describe('slices', () => {
  const slices = [5, 3, 0, -2, 1, 1].map((value, index) => ({ id: String(index), label: '', value }));
  const rest = { id: 'rest', label: 'Other', value: 0 };

  test('the rest becomes one, and what is no part goes', () => {
    expect(foldSlices(slices, 6, rest).map(({ value }) => value)).toEqual([5, 3, 1, 1]);
    expect(foldSlices(slices, 3, rest).map(({ id, value }) => [id, value])).toEqual([
      ['0', 5],
      ['1', 3],
      ['rest', 2],
    ]);
  });

  test('go round from the top', () => {
    const ends = sliceEnds([1, 1, 2]);
    expect(ends).toEqual([0.25, 0.5, 1]);
    expect(sliceAt(ends, { x: 0.5, y: -0.5 })).toBe(0);
    expect(sliceAt(ends, { x: 0.5, y: 0.5 })).toBe(1);
    expect(sliceAt(ends, { x: -0.5, y: 0 })).toBe(2);
    expect(sliceAt(ends, { x: 0.9, y: 0.9 })).toBeNull();
  });

  test('a thin one stays to be seen, and a whole one has no gap', () => {
    const [, first, last] = [undefined, ...arcPoints(0, 0.002, true).slice(1), undefined];
    expect(first).not.toEqual(last);
    expect(arcPoints(0, 1, false).every(([x, y]) => Math.abs(Math.hypot(x, y) - 1) < 1e-9)).toBe(true);
  });
});

test('only the entry for charts needs d3, and the board needs no chart', () => {
  const src = path.resolve(import.meta.dirname, '../../packages/ui/src');
  const usesD3 = (entry: string): string[] =>
    closure([path.join(src, entry)])
      .map(({ file }) => file)
      .filter((file) => /from 'd3-/.test(readFileSync(path.resolve(src, '../../..', file), 'utf8')));
  expect(usesD3('chart.ts')).not.toEqual([]);
  expect(usesD3('index.ts')).toEqual([]);
  expect(usesD3('board.ts')).toEqual([]);
});
