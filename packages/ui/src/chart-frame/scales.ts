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
  /** The frame makes them round. The same two numbers in several charts make them comparable. */
  min: number;
  max: number;
  /** Begins and ends just there, as the first and last bucket do, and not at a round number. */
  exact?: boolean;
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

/** From here on 12,900 is "13K", or the labels take the room of the chart. */
const compactFrom = 10_000;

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
    return make(axis.from, axis.to, 0, timeTicks(axis.from, axis.to, count, locale, timeZone));
  }
  if (axis.type === 'band') {
    const { names } = axis;
    const band = size / Math.max(1, names.length);
    // Every second, third, or tenth name when they have no room beside each other.
    const step = Math.max(1, Math.ceil(room / band));
    const ticks = names.flatMap((label, value) => (value % step === 0 ? [{ value, label }] : []));
    return make(-0.5, Math.max(1, names.length) - 0.5, band, ticks);
  }
  const linear = scaleLinear().domain(openDomain(axis));
  const scale = axis.exact ? linear : linear.nice(count);
  const [min = 0, max = 1] = scale.domain();
  const values = scale.ticks(count);
  const largest = Math.max(Math.abs(min), Math.abs(max));
  const write = numberFormatter(locale, { ...(largest >= compactFrom ? { notation: 'compact' } : {}), ...axis.format });
  return make(
    min,
    max,
    0,
    values.map((value) => ({ value, label: write.format(value) })),
  );
}
