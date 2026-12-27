import { maxSeries, type SeriesColor, seriesColorOf } from '../core/chart/series';
import type { PieSlice } from './pie-chart';

/**
 * Only what is a part of a whole, and never more than `most`: the smallest ones are added up in the last one. The others stay
 * in the order of the app.
 *
 * Each has the colour of its place in the whole list, so a slice that is empty today does not give its colour to the next.
 * After the sixth place there is only grey, and then a large slice takes a colour that no other one has.
 */
export function foldSlices(slices: readonly PieSlice[], most: number, rest: PieSlice): PieSlice[] {
  const parts = slices
    .map((slice, place) => ({ slice, place }))
    .filter(({ slice: { value } }) => Number.isFinite(value) && value > 0);
  const largest = parts.toSorted((one, other) => other.slice.value - one.slice.value);
  const kept = new Set(parts.length <= most ? parts : largest.slice(0, Math.max(1, most - 1)));
  const shown = parts.filter((part) => kept.has(part));
  const taken = new Set<SeriesColor>(
    shown.flatMap(({ slice, place }) => slice.color ?? (place < maxSeries ? seriesColorOf(place) : [])),
  );
  const free = Array.from({ length: maxSeries }, (_, place) => seriesColorOf(place)).filter((one) => !taken.has(one));
  const colored = shown.map(({ slice, place }) => {
    const color = slice.color ?? (place < maxSeries ? undefined : free.shift());
    return Object.assign({}, slice, { color: color ?? seriesColorOf(place) });
  });
  if (kept.size === parts.length) return colored;
  const sum = parts.filter((part) => !kept.has(part)).reduce((total, { slice }) => total + slice.value, 0);
  return [...colored, { ...rest, value: sum }];
}

/** Where each part ends, from 0 to 1, going round from the top. */
export function sliceEnds(values: readonly number[]): number[] {
  const whole = values.reduce((total, value) => total + value, 0);
  let sum = 0;
  return values.map((value) => (sum += value) / whole);
}

/** The slice at a place, with the middle at 0 and the edge at 1. `null` outside. */
export function sliceAt(ends: readonly number[], { x, y }: { x: number; y: number }): number | null {
  if (Math.hypot(x, y) > 1 || ends.length === 0) return null;
  const turn = Math.atan2(x, -y) / (Math.PI * 2);
  const part = turn < 0 ? turn + 1 : turn;
  const index = ends.findIndex((end) => part <= end);
  return index === -1 ? ends.length - 1 : index;
}

/** Half of the room between two slices, as part of the radius. The same everywhere, and not wider at the edge. */
const gap = 0.012;

/** The outline of a slice, with the middle at 0 and the edge at 1. */
export function arcPoints(from: number, to: number, hasGap: boolean): [x: number, y: number][] {
  const [start, end] = [from * Math.PI * 2, to * Math.PI * 2];
  const middle = (start + end) / 2;
  // A thin slice stays: with the whole room taken away nobody would see it.
  const inset = hasGap ? Math.min(gap, (end - start) / 4) : 0;
  // Both sides move inwards, so the point goes outwards along the middle.
  const out = inset === 0 ? 0 : Math.min(0.5, inset / Math.sin(Math.min(Math.PI / 2, (end - start) / 2)));
  const steps = Math.max(2, Math.ceil((to - from) * 90));
  const points: [number, number][] =
    end - start >= Math.PI * 2 ? [] : [[Math.sin(middle) * out, -Math.cos(middle) * out]];
  for (let step = 0; step <= steps; step += 1) {
    const angle = start + inset + ((end - start - inset * 2) * step) / steps;
    points.push([Math.sin(angle), -Math.cos(angle)]);
  }
  return points;
}
