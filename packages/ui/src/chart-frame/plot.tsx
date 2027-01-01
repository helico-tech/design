'use client';

import * as React from 'react';
import type { ElementSize } from '../core/chart/use-size';
import { usePicked } from '../core/store';
import { type ChartCursor, markedSeries } from './cursor';
import type { DrawnSeries } from './legend';
import type { ChartScale } from './scales';

/** What marks need to draw. Places are pixels from the left and the top. */
export interface ChartPlot extends ElementSize {
  x: ChartScale;
  y: ChartScale;
  /** Without the hidden ones, each with its colour. */
  series: readonly DrawnSeries[];
  /** The page is read from right to left, and so is the chart: `x` has its first value at the right. */
  mirrored: boolean;
  /** Too low for words at a line, which would hide the data. The frame then writes the names of `lines` above the plot. */
  low: boolean;
  cursor: ChartCursor;
}

export interface SeriesMarksProps {
  plot: ChartPlot;
  series: DrawnSeries;
  children: React.ReactNode;
}

/**
 * Everything that is drawn for one series. Its colour, its shape and whether it steps back are attributes here, so that the
 * marks in it need not be drawn again when the pointer goes over the legend.
 */
export function SeriesMarks({ plot, series, children }: SeriesMarksProps): React.ReactElement {
  const marked = usePicked(plot.cursor, markedSeries);
  const isDimmed = marked !== null && marked !== series.id;
  return (
    <div
      data-slot="chart-series"
      data-color={series.color}
      data-mark={series.mark ?? undefined}
      data-dimmed={isDimmed ? '' : undefined}
    >
      {children}
    </div>
  );
}

/**
 * For lines. It is as large as the plot, and stretches with it: on paper the plot is narrower than on the screen, and nobody
 * measures it again.
 */
export function PlotLines({
  plot: { width, height },
  children,
  ...props
}: Omit<React.ComponentProps<'svg'>, 'height' | 'preserveAspectRatio' | 'viewBox' | 'width'> & {
  plot: ElementSize;
}): React.ReactElement {
  return (
    <svg {...props} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      {children}
    </svg>
  );
}

const percent = (pixels: number, of: number): string => `${(pixels / of) * 100}%`;

export interface PlotBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * For everything with a ground: a bar, a cell. It is a box of HTML, because CSS can give that a hatch, blocks or one round
 * end, and an SVG shape gets those only from a `url()`, which a design may not have.
 */
export const boxStyle = ({ width, height }: ElementSize, box: PlotBox): React.CSSProperties => ({
  left: percent(box.left, width),
  top: percent(box.top, height),
  width: percent(box.width, width),
  height: percent(box.height, height),
});

/** The part of a box that is in the plot. The app can choose ends of the axes that are nearer than the values. */
export function clipBox({ width, height }: ElementSize, box: PlotBox): PlotBox {
  const [left, top] = [Math.max(0, box.left), Math.max(0, box.top)];
  return {
    left,
    top,
    width: Math.max(0, Math.min(width, box.left + box.width) - left),
    height: Math.max(0, Math.min(height, box.top + box.height) - top),
  };
}

/** How wide the words at a line that stands may be, on the side with the most room. `at` is from 0 to 1. */
export const roomBeside = (at: number, { width }: ElementSize): string =>
  `${Math.floor(Math.max(at, 1 - at) * width)}px`;

/** Whether a point is in the plot. The app can choose ends of the axes that leave some out. */
export const isInPlot = ({ width, height }: ElementSize, left: number, top: number): boolean =>
  left >= -0.5 && left <= width + 0.5 && top >= -0.5 && top <= height + 0.5;

/**
 * For a ground of any shape, such as an area: a box as large as the plot, cut out along its points. In parts of the plot and
 * not in pixels, so that it stretches with the lines.
 */
export function cutStyle(
  { width, height }: ElementSize,
  points: readonly (readonly [number, number])[],
): React.CSSProperties {
  const places = points.map(([x, y]) => `${((x / width) * 100).toFixed(2)}% ${((y / height) * 100).toFixed(2)}%`);
  return { clipPath: `polygon(${places.join(',')})` };
}
