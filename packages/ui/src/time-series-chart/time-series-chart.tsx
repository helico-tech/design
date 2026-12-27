'use client';

import * as React from 'react';
import { extentOf, lineBreak, pickPoints, piecesOf } from '../core/chart/reduce';
import { SeriesShape } from '../core/chart/shape';
import { type StackedValues, stackValues } from '../core/chart/stack';
import { useLocale } from '../core/locale';
import { useOwnElement } from '../core/use-own-element';
import { ChartFrame, type ChartFrameProps, type ChartOptions, type ChartThreshold } from '../chart-frame/chart-frame';
import { type ChartCurve, curvePoints, linePath, type PlotPoint } from '../chart-frame/curve';
import type { ChartSeries, DrawnSeries } from '../chart-frame/legend';
import { boxStyle, type ChartPlot, cutStyle, PlotLines, SeriesMarks } from '../chart-frame/plot';
import type { NumberAxis } from '../chart-frame/scales';
import { timeName } from '../chart-frame/time-ticks';
import { useDesign } from '../design/provider';
import type { TimeBuffer } from './time-buffer';
import type { timeSeriesChartSpec } from './time-series-chart.spec';
import { useBuffer } from './use-buffer';

export interface TimeSeries extends ChartSeries {
  type?: 'area' | 'bar' | 'line';
  /** One for each of `times`. `null` is a gap, and never zero. Leave it out with a `buffer`. */
  values?: ArrayLike<number | null>;
}

export interface TimeMarker {
  time: number;
  /** What happened: "Release 2.4". */
  label: string;
  tone?: (typeof timeSeriesChartSpec.attributes.tone)[number];
}

export interface TimeSeriesChartProps
  extends ChartOptions, Pick<ChartFrameProps, 'onRangeChange' | 'onSelect' | 'range' | 'thresholds'> {
  /** In milliseconds, going up. All series share them. */
  times?: ArrayLike<number>;
  /** At most six. More nobody can tell apart: add the rest up as "Other", or make more charts. */
  series: readonly TimeSeries[];
  /** Milliseconds between two values. A larger distance is then a gap, and bars know their width. */
  interval?: number;
  /** The first time whose value still changes, such as the start of this hour. From there on lines are dashed. */
  incompleteAfter?: number;
  /** Lays areas on each other. Bars always are, because one would hide the other. */
  stacked?: boolean;
  curve?: ChartCurve;
  /** What the axis shows. Without it all times. */
  from?: number;
  to?: number;
  /** The ends of the value axis. Areas and bars always have zero in it, or their size would say something untrue. */
  min?: number;
  max?: number;
  format?: Intl.NumberFormatOptions;
  /** Things that happened: a release, an alarm. */
  markers?: readonly TimeMarker[];
  /** For values that keep coming, in place of `times` and `values`. */
  buffer?: TimeBuffer;
  /** With a `buffer`: how many milliseconds show. */
  window?: number;
}

const noTimes: readonly number[] = [];

/** Fewer pixels than this for one bar, and they become one ground with steps. */
const leastBar = 3;

/** Lines, areas and bars over time, also mixed. For names in place of times use `BarChart`. */
export function TimeSeriesChart({
  times: ownTimes = noTimes,
  series,
  interval,
  incompleteAfter = Number.POSITIVE_INFINITY,
  stacked = false,
  curve = 'linear',
  from: ownFrom,
  to: ownTo,
  min,
  max,
  format,
  markers,
  buffer,
  window: seen,
  thresholds,
  ref,
  ...props
}: TimeSeriesChartProps): React.ReactElement {
  const { strings, timeZone } = useDesign();
  const locale = useLocale();
  const [element, setElement] = useOwnElement(ref);
  const view = useBuffer(buffer, element);
  const times = view?.times ?? ownTimes;
  const count = times.length;
  const byId = new Map(series.map((one) => [one.id, one]));
  const valuesOf = (id: string): ArrayLike<number | null> => view?.values[id] ?? byId.get(id)?.values ?? [];
  const typeOf = (id: string): 'area' | 'bar' | 'line' => byId.get(id)?.type ?? 'line';
  const hasBars = series.some(({ type }) => type === 'bar');

  const step = interval ?? (count > 1 ? (times[count - 1]! - times[0]!) / (count - 1) : 0);
  // Half a bar stands out on both sides.
  const rest = hasBars ? step / 2 : 0;
  const last = (count > 0 ? times[count - 1]! : 0) + rest;
  const to = ownTo ?? last;
  const from = ownFrom ?? (seen === undefined ? (count > 0 ? times[0]! : 0) - rest : to - seen);

  const piles = (shown: readonly DrawnSeries[]): Map<string, StackedValues> => {
    const result = new Map<string, StackedValues>();
    for (const type of stacked ? (['area', 'bar'] as const) : (['bar'] as const)) {
      const ids = shown.map(({ id }) => id).filter((id) => typeOf(id) === type);
      const values = stackValues(ids.map(valuesOf));
      for (const [index, id] of ids.entries()) result.set(id, values[index]!);
    }
    return result;
  };
  const valueAxis = (shown: readonly DrawnSeries[]): NumberAxis => {
    const stacks = piles(shown);
    const hasGround = shown.some(({ id }) => typeOf(id) !== 'line');
    const lists = shown.map(({ id }) => stacks.get(id)?.to ?? valuesOf(id));
    const limits = (thresholds ?? []).map(({ value }: ChartThreshold) => value);
    const [low, high] = extentOf(...lists, limits, hasGround ? [0] : []) ?? [0, 1];
    return { type: 'number', min: min ?? low, max: max ?? high, format };
  };

  return (
    <ChartFrame
      {...props}
      ref={setElement}
      series={series}
      mark={typeOf}
      x={{ type: 'time', from, to }}
      y={valueAxis}
      places={times}
      thresholds={thresholds}
      readout={{
        count,
        title: strings.chartTime,
        nameOf: (index) => timeName(times[index]!, step, locale, timeZone),
        valueOf: (id, index) => valuesOf(id)[index],
        format,
        noteOf: (index) => (times[index]! >= incompleteAfter ? strings.chartIncomplete : undefined),
      }}
      dots={(id, index) => {
        const value = valuesOf(id)[index];
        if (typeOf(id) === 'bar' || !stacked || typeOf(id) === 'line') return typeOf(id) === 'bar' ? null : value;
        // The top of its area. Nothing is below it that has no value here.
        let top = 0;
        for (const one of series) {
          if (typeOf(one.id) === 'area') top += valuesOf(one.id)[index] || 0;
          if (one.id === id) break;
        }
        return value === null ? null : top;
      }}
    >
      {(plot) => {
        const stacks = piles(plot.series);
        const bars = plot.series.filter(({ id }) => typeOf(id) === 'bar').map(({ id }) => id);
        return (
          <>
            {plot.series.map((one) => (
              <SeriesMarks key={one.id} plot={plot} series={one}>
                <TimeMarks
                  plot={plot}
                  color={one.color}
                  type={typeOf(one.id)}
                  times={times}
                  values={valuesOf(one.id)}
                  pile={stacks.get(one.id)}
                  above={bars.slice(bars.indexOf(one.id) + 1).map((id) => valuesOf(id))}
                  step={step}
                  maxStep={interval === undefined ? undefined : interval * 1.5}
                  incompleteAfter={incompleteAfter}
                  curve={curve}
                />
              </SeriesMarks>
            ))}
            {markers?.map(({ time, label, tone = 'neutral' }) => {
              if (time < from || time > to) return null;
              const at = plot.x.at(time) / plot.width;
              return (
                <div
                  key={`${time} ${label}`}
                  data-slot="time-series-marker"
                  data-tone={tone}
                  // Its words stand on the side with the most room.
                  data-edge={at < 0.5 ? 'start' : 'end'}
                  style={{ '--ui-at': at } as React.CSSProperties}
                >
                  <span data-slot="time-series-marker-label">{label}</span>
                </div>
              );
            })}
          </>
        );
      }}
    </ChartFrame>
  );
}

interface TimeMarksProps {
  plot: ChartPlot;
  color: DrawnSeries['color'];
  type: 'area' | 'bar' | 'line';
  times: ArrayLike<number>;
  values: ArrayLike<number | null>;
  pile: StackedValues | undefined;
  /** The bars that lie on this one. */
  above: readonly ArrayLike<number | null>[];
  step: number;
  maxStep: number | undefined;
  incompleteAfter: number;
  curve: ChartCurve;
}

/** One series. It only draws: every number here was worked out by the frame. */
function TimeMarks({
  plot,
  color,
  type,
  times,
  values,
  pile,
  above,
  step,
  maxStep,
  incompleteAfter,
  curve,
}: TimeMarksProps): React.ReactElement {
  const { x, y } = plot;
  const tops = pile?.to ?? values;
  const zero = y.at(Math.min(y.max, Math.max(y.min, 0)));
  const bandwidth = Math.abs(x.at(step) - x.at(0));
  if (type === 'bar' && bandwidth >= leastBar) {
    const gap = Math.max(1, Math.min(8, bandwidth * 0.2));
    const boxes: React.ReactElement[] = [];
    for (let index = 0; index < times.length; index += 1) {
      const value = values[index];
      const time = times[index]!;
      if (value === null || value === undefined || !Number.isFinite(value) || value === 0) continue;
      if (time < x.min - step || time > x.max + step) continue;
      const [start, end] = [y.at(pile?.from[index] ?? 0), y.at(pile?.to[index] ?? value)];
      const covered = above.some((list) => (value < 0 ? (list[index] ?? 0) < 0 : (list[index] ?? 0) > 0));
      boxes.push(
        <span
          key={time}
          data-slot="time-series-bar"
          data-end={covered ? undefined : ''}
          data-negative={value < 0 ? '' : undefined}
          data-incomplete={time >= incompleteAfter ? '' : undefined}
          style={boxStyle(plot, {
            left: x.at(time) - bandwidth / 2 + gap / 2,
            top: Math.min(start, end),
            width: bandwidth - gap,
            height: Math.abs(end - start),
          })}
        />,
      );
    }
    return <>{boxes}</>;
  }

  const picked = pickPoints(times, tops, { from: x.min, to: x.max, columns: plot.width, maxStep });
  // With several points in one column a curve between them would be made of nothing.
  const isReduced = picked.length > plot.width / 2;
  const shape = type === 'bar' ? 'step' : isReduced ? 'linear' : curve;
  const pieces = piecesOf(picked);
  const placed = (indices: readonly number[], list: ArrayLike<number | null>): PlotPoint[] =>
    indices.map((index) => [x.at(times[index]!), list[index] === undefined ? zero : y.at(list[index]!)]);
  const lastIndex = picked.findLast((index) => index !== lineBreak);
  const paths = type === 'bar' ? [] : pieces.filter((piece) => piece.length > 1);

  return (
    <>
      {type === 'line'
        ? null
        : pieces.map((piece, order) => {
            const top = curvePoints(placed(piece, tops), shape);
            const bottom = pile
              ? curvePoints(placed(piece, pile.from), shape)
              : ([
                  [top[0]![0], zero],
                  [top.at(-1)![0], zero],
                ] as const);
            return (
              <div
                // Not its first time: with a stream that is another one each moment, and every element would be made again.
                // oxlint-disable-next-line react/no-array-index-key -- A piece has nothing that stays but its place.
                key={order}
                data-slot="time-series-area"
                style={cutStyle(plot, [...top, ...bottom.toReversed()])}
              />
            );
          })}
      {paths.length > 0 ? (
        <PlotLines plot={plot}>
          {paths.flatMap((piece, order) => {
            const all = curvePoints(placed(piece, tops), shape);
            const split = piece.findIndex((index) => times[index]! >= incompleteAfter);
            // The dashes begin at the last value that is sure.
            const edge = split === -1 ? null : x.at(times[piece[Math.max(0, split - 1)]!]!);
            const isAfter = ([at]: PlotPoint): boolean => edge !== null && (plot.mirrored ? at <= edge : at >= edge);
            const isBefore = ([at]: PlotPoint): boolean => edge === null || (plot.mirrored ? at >= edge : at <= edge);
            const [sure, rest] = [all.filter(isBefore), all.filter(isAfter)];
            return [
              sure.length > 1 ? (
                // oxlint-disable-next-line react/no-array-index-key -- As above.
                <path key={order} d={linePath(sure)} vectorEffect="non-scaling-stroke" data-slot="time-series-line" />
              ) : null,
              rest.length > 1 ? (
                <path
                  // oxlint-disable-next-line react/no-array-index-key -- As above.
                  key={`${order} incomplete`}
                  d={linePath(rest)}
                  vectorEffect="non-scaling-stroke"
                  data-slot="time-series-line"
                  data-incomplete=""
                />
              ) : null,
            ];
          })}
        </PlotLines>
      ) : null}
      {type === 'bar'
        ? null
        : pieces
            // A value between two gaps has no line. Without this nobody would see it.
            .filter((piece) => piece.length === 1 && piece[0] !== lastIndex)
            .map(([index]) => (
              <span
                key={times[index!]}
                data-slot="time-series-point"
                style={boxStyle(plot, { left: x.at(times[index!]!), top: y.at(tops[index!]!), width: 0, height: 0 })}
              />
            ))}
      {type === 'bar' || lastIndex === undefined || times[lastIndex]! > x.max ? null : (
        <span
          data-slot="time-series-end"
          style={boxStyle(plot, { left: x.at(times[lastIndex]!), top: y.at(tops[lastIndex]!), width: 0, height: 0 })}
        >
          <SeriesShape color={color} slot="time-series-end-shape" />
        </span>
      )}
    </>
  );
}
