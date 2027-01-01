'use client';

import * as React from 'react';
import { ChartFrame, type ChartFrameProps, type ChartOptions } from '../chart-frame/chart-frame';
import type { ChartSeries, DrawnSeries } from '../chart-frame/legend';
import { boxStyle, type ChartPlot, clipBox, isInPlot, SeriesMarks } from '../chart-frame/plot';
import type { ElementSize } from '../core/chart/use-size';
import type { NumberAxis } from '../chart-frame/scales';
import { extentOf } from '../core/chart/reduce';
import { type StackedValues, stackValues } from '../core/chart/stack';
import { useDesign } from '../design/provider';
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
  /** Writes the number at the end of each bar, when the bars are wide enough for it. Not with a stack: there it has no room. */
  showValues?: boolean;
  /** The ends of the value axis. Zero is always in it, or the length of a bar would say something untrue. */
  min?: number;
  max?: number;
  format?: Intl.NumberFormatOptions;
  /** The index of the chosen name. */
  selected?: number | null;
  onSelect?: (index: number) => void;
}

const noRoom: ElementSize = { width: 0, height: 0 };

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
  const { strings } = useDesign();
  // The numbers stand outside the bars, and only the browser knows how large they are.
  const [words, setWords] = React.useState(noRoom);
  const hasWords = showValues && !stacked;
  const byId = new Map(series.map((one) => [one.id, one.values]));
  const valuesOf = (id: string): ArrayLike<number | null> => byId.get(id) ?? [];
  const isLying = orientation === 'horizontal';
  const nameAxis = { type: 'band', names } as const;
  const valueAxis = (shown: readonly DrawnSeries[]): NumberAxis => {
    const lists = shown.map(({ id }) => valuesOf(id));
    const ends = stacked ? stackValues(lists).map(({ to }) => to) : lists;
    const limits = (thresholds ?? []).map(({ value }) => value);
    const [low, high] = extentOf(...ends, limits, [0]) ?? [0, 1];
    const [least, most] = [Math.min(0, min ?? low), Math.max(0, max ?? high)];
    const length = isLying ? words.width : words.height;
    // The plot uses whole pixels, but the bars and their words can end between pixels.
    const room = hasWords && length > 0 ? Math.ceil(length) + 1 : 0;
    return { type: 'number', min: least, max: most, format, pad: [least < 0 ? room : 0, most > 0 ? room : 0] };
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
        noteOf: (index) => (index === selected ? strings.chartSelected : undefined),
        valueOf: (id, index) => valuesOf(id)[index],
        format,
      }}
      onSelect={onSelect && (({ index }) => onSelect(index))}
    >
      {(plot) => {
        const piles = stacked ? stackValues(plot.series.map(({ id }) => valuesOf(id))) : [];
        const bars = plot.series.map((one, place) => (
          <SeriesMarks key={one.id} plot={plot} series={one}>
            <Bars
              plot={plot}
              orientation={orientation}
              count={names.length}
              values={valuesOf(one.id)}
              pile={piles[place]}
              above={stacked ? plot.series.slice(place + 1).map(({ id }) => valuesOf(id)) : []}
              place={stacked ? 0 : place}
              places={stacked ? 1 : plot.series.length}
              words={hasWords ? words : null}
              selected={selected}
              format={format}
            />
          </SeriesMarks>
        ));
        return (
          <>
            {bars}
            {hasWords ? <MeasureValues onMeasure={setWords} /> : null}
          </>
        );
      }}
    </ChartFrame>
  );
}

/** Tells how large the largest number at a bar is. It grows and never shrinks, or the bars would go up and down with it. */
function MeasureValues({
  onMeasure,
}: {
  onMeasure: React.Dispatch<React.SetStateAction<ElementSize>>;
}): React.ReactElement {
  const ref = React.useRef<HTMLElement>(null);
  React.useLayoutEffect(() => {
    const values = ref.current?.parentElement?.querySelectorAll<HTMLElement>('[data-slot="bar-chart-value"]') ?? [];
    let { width, height } = noRoom;
    for (const value of values) {
      const box = value.getBoundingClientRect();
      width = Math.max(width, box.width);
      height = Math.max(height, box.height);
    }
    onMeasure((before) =>
      width > before.width || height > before.height
        ? { width: Math.max(width, before.width), height: Math.max(height, before.height) }
        : before,
    );
  });
  return <i ref={ref} hidden />;
}

interface BarsProps {
  plot: ChartPlot;
  orientation: 'horizontal' | 'vertical';
  /** How many names there are. More values than that have no place. */
  count: number;
  values: ArrayLike<number | null>;
  pile: StackedValues | undefined;
  above: readonly ArrayLike<number | null>[];
  /** Which one of the bars beside each other it is. */
  place: number;
  places: number;
  /** The size of the largest number at a bar. `null` without numbers. */
  words: ElementSize | null;
  selected: number | null;
  format: Intl.NumberFormatOptions | undefined;
}

function Bars({
  plot,
  orientation,
  count,
  values,
  pile,
  above,
  place,
  places,
  words,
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
  // Numbers that lie on each other nobody can read. They are still in the tooltip and the table.
  const hasRoom =
    words !== null && (isLying ? words.height : words.width) <= width + (places === 1 ? along.band - group : 0);
  return (
    <>
      {Array.from({ length: Math.min(count, values.length) }, (_, index) => {
        const value = values[index];
        if (value === null || value === undefined || !Number.isFinite(value)) return null;
        const [start, end] = [across.at(pile?.from[index] ?? 0), across.at(pile?.to[index] ?? value)];
        const side = along.at(index) - group / 2 + order * width + gap / 2;
        // One among thousands is still there to see, and zero is not.
        const length = value === 0 ? 0 : Math.max(1, Math.abs(end - start));
        const near = end < start ? start - length : start;
        const box = clipBox(
          plot,
          isLying
            ? { left: near, top: side, width: length, height: width - gap }
            : { left: side, top: near, width: width - gap, height: length },
        );
        const isWhole = isInPlot(plot, isLying ? end : 0, isLying ? 0 : end);
        const towardStart = isLying ? value < 0 !== plot.mirrored : value >= 0;
        const [before, after] = isLying
          ? [box.left, plot.width - box.left - box.width]
          : [box.top, plot.height - box.top - box.height];
        const free = towardStart ? before : after;
        const wordLength = (isLying ? words?.width : words?.height) ?? 0;
        const fits = wordLength > 0 && free >= wordLength + 0.5;
        const isCovered = above.some((list) => (value < 0 ? (list[index] ?? 0) < 0 : (list[index] ?? 0) > 0));
        return (
          <span
            // oxlint-disable-next-line react/no-array-index-key -- The place in the list of names is what it is.
            key={index}
            data-slot="bar-chart-bar"
            data-orientation={orientation}
            // A design may draw a line here, and zero has none.
            data-end={isCovered || value === 0 ? undefined : ''}
            data-negative={value < 0 ? '' : undefined}
            data-selected={selected === index ? '' : undefined}
            style={boxStyle(plot, box)}
          >
            {hasRoom && isWhole ? (
              // Keep its size available for measurement even when the chart cannot show it.
              <span data-slot="bar-chart-value" style={fits ? undefined : { visibility: 'hidden' }}>
                <FormattedNumber value={value} format={format} />
              </span>
            ) : null}
          </span>
        );
      })}
    </>
  );
}
