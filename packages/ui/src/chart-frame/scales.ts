import { scaleLinear } from 'd3-scale';
import { numberFormatter } from '../core/locale';
import { timeTicks } from './time-ticks';

export interface TimeAxis {
  type: 'time';
  /** In milliseconds, as `Date.now()`. */
  from: number;
  to: number;
}

export interface NumberAxis {
  type: 'number';
  /** What it measures, at its end. For a chart with two axes of numbers, where nothing else says it. */
  title?: string;
  /** The frame makes them round. The same two numbers in several charts make them comparable. */
  min: number;
  max: number;
  /** Begins and ends just there, as the first and last bucket do, and not at a round number. */
  exact?: boolean;
  /** Counts of things: there is nothing between two whole numbers, so no tick either. */
  whole?: boolean;
  /** Pixels that stay free before `min` and after `max`, for words that stand outside their mark. */
  pad?: readonly [start: number, end: number];
  format?: Intl.NumberFormatOptions;
}

/** One place for each name, all of the same width. */
export interface BandAxis {
  type: 'band';
  names: readonly string[];
}

export type ChartAxis = BandAxis | NumberAxis | TimeAxis;

export interface ChartTick {
  value: number;
  /** From the left or the top, from 0 to 1. */
  part: number;
  label: string;
}

/** From a value to pixels and back. Of a `band` the value is the index of the name, and the place is its middle. */
export interface ChartScale {
  at: (value: number) => number;
  invert: (place: number) => number;
  /** The width of one band. 0 on the other axes. */
  band: number;
  min: number;
  max: number;
  ticks: readonly ChartTick[];
}

export interface ScaleOptions {
  /** In pixels. */
  size: number;
  /** From right to left, or from the bottom to the top. */
  reversed: boolean;
  /** How many pixels a label needs. */
  room: number;
  locale: Intl.LocalesArgument;
  timeZone: string | undefined;
}

/** `min` and `max` around zero when all values are the same, or the line would have no place. */
function openDomain({ min, max }: NumberAxis): [number, number] {
  if (max > min) return [min, max];
  return max === 0 || !Number.isFinite(max) ? [0, 1] : [Math.min(0, max), Math.max(0, max)];
}

/** From here on 13,000 is "13K", or the labels take the room of the chart. */
const compactFrom = 10_000;

/** With as many digits as it takes: 12,500 beside 13,000 is "12.5K", or two ticks would both say "13K". */
function tickLabels(
  values: readonly number[],
  locale: Intl.LocalesArgument,
  format: Intl.NumberFormatOptions,
): string[] {
  const write = (options: Intl.NumberFormatOptions): string[] =>
    values.map((value) => numberFormatter(locale, options).format(value));
  let labels = write(format);
  for (let digits = 1; digits <= 6 && new Set(labels).size < labels.length; digits += 1) {
    const maximumFractionDigits = Math.max(digits, format.minimumFractionDigits ?? 0);
    labels = write({ ...format, maximumFractionDigits, maximumSignificantDigits: undefined });
  }
  return labels;
}

const leastRoom = 40;

export function makeScale(axis: ChartAxis, { size, reversed, room, locale, timeZone }: ScaleOptions): ChartScale {
  // Names stand as close as they can. Between numbers there is room, because nobody needs all of them.
  const count = Math.max(2, Math.floor(size / Math.max(leastRoom, room)));
  const make = (min: number, max: number, band: number, ticks: { value: number; label: string }[]): ChartScale => {
    const part = (value: number): number => {
      const share = (value - min) / (max - min);
      return reversed ? 1 - share : share;
    };
    return {
      at: (value) => part(value) * size,
      invert: (place) => min + (reversed ? 1 - place / size : place / size) * (max - min),
      band,
      min,
      max,
      ticks: ticks.map((tick) => ({ ...tick, part: part(tick.value) })),
    };
  };

  if (axis.type === 'time') {
    // One moment is no axis. Without a length every place on it would be no number.
    const to = axis.to > axis.from ? axis.to : axis.from + 1;
    return make(axis.from, to, 0, timeTicks(axis.from, to, count, locale, timeZone));
  }
  if (axis.type === 'band') {
    const { names } = axis;
    const band = size / Math.max(1, names.length);
    // Every second, third, or tenth name when they have no room beside each other.
    const step = Math.max(1, Math.ceil(room / band));
    const ticks = names.flatMap((label, value) => (value % step === 0 ? [{ value, label }] : []));
    return make(-0.5, Math.max(1, names.length) - 0.5, band, ticks);
  }
  const [low, high] = openDomain(axis);
  const scale = scaleLinear().domain([low, high]);
  if (!axis.exact) scale.nice(count);
  const [before, after] = axis.pad ?? [0, 0];
  // Keep at least a quarter of the plot for the marks, even with numbers at both ends.
  if (before + after > 0 && before + after < size * 0.75) {
    const [start = low, end = high] = scale.domain();
    const pixel = Math.max(
      (high - low) / (size - before - after),
      (end - low) / (size - before),
      (high - start) / (size - after),
    );
    scale.domain([Math.min(start, low - pixel * before), Math.max(end, high + pixel * after)]);
  }
  const [min = 0, max = 1] = scale.domain();
  const values = scale.ticks(count).filter((value) => !axis.whole || Number.isInteger(value));
  const largest = Math.max(Math.abs(min), Math.abs(max));
  const labels = tickLabels(values, locale, {
    ...(largest >= compactFrom ? { notation: 'compact' } : {}),
    ...axis.format,
  });
  return make(
    min,
    max,
    0,
    values.map((value, index) => ({ value, label: labels[index]! })),
  );
}
