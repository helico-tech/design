'use client';

import type * as React from 'react';
import { ChartFrame, type ChartFrameProps, type ChartOptions } from '../chart-frame/chart-frame';
import type { ChartSeries, DrawnSeries } from '../chart-frame/legend';
import { boxStyle, SeriesMarks } from '../chart-frame/plot';
import type { NumberAxis } from '../chart-frame/scales';
import { timeName } from '../chart-frame/time-ticks';
import { extentOf, firstFrom } from '../core/chart/reduce';
import { stackValues } from '../core/chart/stack';
import { numberFormatter, useLocale } from '../core/locale';
import { useDesign } from '../design/provider';

export interface HistogramSeries extends ChartSeries {
  /** How many are in each bucket: one less than there are `edges`. */
  counts: ArrayLike<number>;
}

export interface HistogramProps extends ChartOptions, Pick<ChartFrameProps, 'onRangeChange' | 'range'> {
  /** Where the buckets begin, and where the last one ends. They need not have the same width. */
  edges: ArrayLike<number>;
  /** What is measured: "Duration". */
  title: string;
  /** More than one lie on each other, such as the levels of a log. */
  series: readonly HistogramSeries[];
  /** What the edges are. */
  unit?: 'number' | 'time';
  /** Of the edges, when they are numbers. */
  edgeFormat?: Intl.NumberFormatOptions;
  format?: Intl.NumberFormatOptions;
}

/** How often values occur, from low to high. People can choose a part of it, as a filter. For names use `BarChart`. */
export function Histogram({
  edges,
  title,
  series,
  unit = 'number',
  edgeFormat,
  format,
  range,
  onRangeChange,
  ...props
}: HistogramProps): React.ReactElement {
  const { strings, timeZone } = useDesign();
  const locale = useLocale();
  const count = Math.max(0, edges.length - 1);
  const [first, last] = [edges[0] ?? 0, edges[count] ?? 1];
  const byId = new Map(series.map((one) => [one.id, one.counts]));
  const countsOf = (id: string): ArrayLike<number> => byId.get(id) ?? [];
  /** The bucket that a value is in. Not the one with the nearest middle: a wide one goes far beyond that. */
  const bucketOf = (value: number): number => Math.min(count, Math.max(1, firstFrom(edges, value))) - 1;
  const spanOf = (value: number): [number, number] => {
    const index = bucketOf(value);
    return [edges[index] ?? first, edges[index + 1] ?? last];
  };
  const middles = Array.from({ length: count }, (_, index) => (edges[index]! + edges[index + 1]!) / 2);
  const isChosen = (index: number): boolean =>
    range !== null && range !== undefined && middles[index]! >= range[0] && middles[index]! <= range[1];
  const write = (edge: number): string =>
    unit === 'time'
      ? timeName(edge, (last - first) / Math.max(1, count), locale, timeZone)
      : numberFormatter(locale, edgeFormat).format(edge);
  const valueAxis = (shown: readonly DrawnSeries[]): NumberAxis => {
    const [, high] = extentOf(...stackValues(shown.map(({ id }) => countsOf(id))).map(({ to }) => to), [0]) ?? [0, 1];
    return { type: 'number', min: 0, max: high, whole: true, format };
  };
  return (
    <ChartFrame
      {...props}
      series={series}
      mark="bar"
      x={
        unit === 'time'
          ? { type: 'time', from: first, to: last }
          : { type: 'number', min: first, max: last, exact: true, format: edgeFormat }
      }
      y={valueAxis}
      places={middles}
      dots={false}
      range={range}
      spanOf={spanOf}
      findPlace={({ x }, plot) => ({ index: bucketOf(plot.x.invert(x)), series: null })}
      // People choose buckets, and the app gets their edges.
      onRangeChange={onRangeChange && ((next) => onRangeChange(next && [spanOf(next[0])[0], spanOf(next[1])[1]]))}
      onSelect={onRangeChange && (({ index }) => onRangeChange([edges[index]!, edges[index + 1]!]))}
      readout={{
        count,
        title,
        noteOf: (index) => (isChosen(index) ? strings.chartSelected : undefined),
        nameOf: (index) => `${write(edges[index]!)} – ${write(edges[index + 1]!)}`,
        valueOf: (id, index) => countsOf(id)[index],
        format,
      }}
    >
      {(plot) => {
        const piles = stackValues(plot.series.map(({ id }) => countsOf(id)));
        return plot.series.map((one, place) => (
          <SeriesMarks key={one.id} plot={plot} series={one}>
            {middles.map((middle, index) => {
              const value = countsOf(one.id)[index];
              if (!value) return null;
              const [left, right] = [plot.x.at(edges[index]!), plot.x.at(edges[index + 1]!)].toSorted((a, b) => a - b);
              const [top, bottom] = [plot.y.at(piles[place]!.to[index]!), plot.y.at(piles[place]!.from[index]!)];
              const gap = right! - left! > 4 ? 1 : 0;
              const isCovered = plot.series.slice(place + 1).some(({ id }) => (countsOf(id)[index] ?? 0) > 0);
              return (
                <span
                  key={middle}
                  data-slot="histogram-bar"
                  data-end={isCovered ? undefined : ''}
                  data-selected={isChosen(index) ? '' : undefined}
                  style={boxStyle(plot, { left: left!, top, width: right! - left! - gap, height: bottom - top })}
                />
              );
            })}
          </SeriesMarks>
        ));
      }}
    </ChartFrame>
  );
}
