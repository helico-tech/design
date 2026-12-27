'use client';

import type * as React from 'react';
import { ChartFrame, type ChartFrameProps, type ChartOptions } from '../chart-frame/chart-frame';
import type { ChartSeries, DrawnSeries } from '../chart-frame/legend';
import { boxStyle, type ChartPlot, SeriesMarks } from '../chart-frame/plot';
import type { NumberAxis } from '../chart-frame/scales';
import { extentOf } from '../core/chart/reduce';
import { type StackedValues, stackValues } from '../core/chart/stack';
import { FormattedNumber } from '../formatted-number/formatted-number';
import type { barChartSpec } from './bar-chart.spec';

export interface BarSeries extends ChartSeries {
  /** One for each of `names`. `null` is no value, and never zero. */
  values: ArrayLike<number | null>;
}

export interface BarChartProps extends ChartOptions, Pick<ChartFrameProps, 'thresholds'> {
  /** What is compared, in the order that helps: largest first, or as the things follow each other. */
  names: readonly string[];
  /** What the names are, such as "Route". The head of the first column of the table. */
  title: string;
  series: readonly BarSeries[];
  /** `horizontal` for long names, or for more than about eight. */
  orientation?: (typeof barChartSpec.axes.orientation)[number];
  /** On each other, for parts of a whole. Without it they stand beside each other. */
  stacked?: boolean;
  /** Writes the number at the end of each bar. Not with a stack: there it has no room. */
  showValues?: boolean;
  /** The ends of the value axis. Zero is always in it, or the length of a bar would say something untrue. */
  min?: number;
  max?: number;
  format?: Intl.NumberFormatOptions;
  /** The index of the chosen name. */
  selected?: number | null;
  onSelect?: (index: number) => void;
}

/** Amounts per name, beside or on each other. For amounts over time use `TimeSeriesChart`, for a ranked list `BarList`. */
export function BarChart({
  names,
  title,
  series,
  orientation = 'vertical',
  stacked = false,
  showValues = false,
  min,
  max,
  format,
  selected = null,
  onSelect,
  thresholds,
  ...props
}: BarChartProps): React.ReactElement {
  const byId = new Map(series.map((one) => [one.id, one.values]));
  const valuesOf = (id: string): ArrayLike<number | null> => byId.get(id) ?? [];
  const isLying = orientation === 'horizontal';
  const nameAxis = { type: 'band', names } as const;
  const valueAxis = (shown: readonly DrawnSeries[]): NumberAxis => {
    const lists = shown.map(({ id }) => valuesOf(id));
    const ends = stacked ? stackValues(lists).map(({ to }) => to) : lists;
    const limits = (thresholds ?? []).map(({ value }) => value);
    const [low, high] = extentOf(...ends, limits, [0]) ?? [0, 1];
    return { type: 'number', min: Math.min(0, min ?? low), max: Math.max(0, max ?? high), format };
  };
  return (
    <ChartFrame
      {...props}
      series={series}
      mark="bar"
      x={isLying ? valueAxis : nameAxis}
      y={isLying ? nameAxis : valueAxis}
      along={isLying ? 'y' : 'x'}
      dots={false}
      thresholds={thresholds}
      readout={{
        count: names.length,
        title,
        nameOf: (index) => names[index] ?? '',
        valueOf: (id, index) => valuesOf(id)[index],
        format,
      }}
      onSelect={onSelect && (({ index }) => onSelect(index))}
    >
      {(plot) => {
        const piles = stacked ? stackValues(plot.series.map(({ id }) => valuesOf(id))) : [];
        return plot.series.map((one, place) => (
          <SeriesMarks key={one.id} plot={plot} series={one}>
            <Bars
              plot={plot}
              orientation={orientation}
              values={valuesOf(one.id)}
              pile={piles[place]}
              above={stacked ? plot.series.slice(place + 1).map(({ id }) => valuesOf(id)) : []}
              place={stacked ? 0 : place}
              places={stacked ? 1 : plot.series.length}
              showValues={showValues && !stacked}
              selected={selected}
              format={format}
            />
          </SeriesMarks>
        ));
      }}
    </ChartFrame>
  );
}

interface BarsProps {
  plot: ChartPlot;
  orientation: 'horizontal' | 'vertical';
  values: ArrayLike<number | null>;
  pile: StackedValues | undefined;
  above: readonly ArrayLike<number | null>[];
  /** Which one of the bars beside each other it is. */
  place: number;
  places: number;
  showValues: boolean;
  selected: number | null;
  format: Intl.NumberFormatOptions | undefined;
}

function Bars({
  plot,
  orientation,
  values,
  pile,
  above,
  place,
  places,
  showValues,
  selected,
  format,
}: BarsProps): React.ReactElement {
  const isLying = orientation === 'horizontal';
  const [along, across] = isLying ? [plot.y, plot.x] : [plot.x, plot.y];
  // A fifth of the band stays free on both sides, so that people see which bars belong together.
  const group = along.band * 0.72;
  const width = group / places;
  const gap = width > 6 ? 2 : 0;
  // The first series is the first that people read, also from right to left.
  const order = !isLying && plot.mirrored ? places - 1 - place : place;
  return (
    <>
      {Array.from({ length: values.length }, (_, index) => {
        const value = values[index];
        if (value === null || value === undefined || !Number.isFinite(value)) return null;
        const [start, end] = [across.at(pile?.from[index] ?? 0), across.at(pile?.to[index] ?? value)];
        const side = along.at(index) - group / 2 + order * width + gap / 2;
        const [near, length] = [Math.min(start, end), Math.abs(end - start)];
        const box = isLying
          ? { left: near, top: side, width: length, height: width - gap }
          : { left: side, top: near, width: width - gap, height: length };
        const isCovered = above.some((list) => (value < 0 ? (list[index] ?? 0) < 0 : (list[index] ?? 0) > 0));
        return (
          <span
            // oxlint-disable-next-line react/no-array-index-key -- The place in the list of names is what it is.
            key={index}
            data-slot="bar-chart-bar"
            data-orientation={orientation}
            data-end={isCovered ? undefined : ''}
            data-negative={value < 0 ? '' : undefined}
            data-selected={selected === index ? '' : undefined}
            style={boxStyle(plot, box)}
          >
            {showValues ? (
              <span data-slot="bar-chart-value">
                <FormattedNumber value={value} format={format} />
              </span>
            ) : null}
          </span>
        );
      })}
    </>
  );
}
