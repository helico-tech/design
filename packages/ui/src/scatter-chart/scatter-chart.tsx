'use client';

import type * as React from 'react';
import { ChartFrame, type ChartFrameProps, type ChartOptions } from '../chart-frame/chart-frame';
import type { ChartPlace } from '../chart-frame/cursor';
import type { ChartSeries } from '../chart-frame/legend';
import { boxStyle, type ChartPlot, PlotLines, SeriesMarks } from '../chart-frame/plot';
import type { NumberAxis } from '../chart-frame/scales';
import { extentOf } from '../core/chart/reduce';
import { SeriesShape } from '../core/chart/shape';
import { useDesign } from '../design/provider';

export interface ScatterPoint {
  id: string;
  x: number;
  y: number;
  /** The id of its series. Leave it out when there is only one. */
  series?: string;
  /** What it is: "Halvard, 07:10". */
  label: string;
}

/** An axis of numbers. */
export interface ScatterAxis {
  /** What it measures: "Passengers". It stands at the axis, and is the head of the column in the table. */
  label: string;
  /** A point outside of these is left out. Without them the axis has room for all. */
  min?: number;
  max?: number;
  format?: Intl.NumberFormatOptions;
}

export interface ScatterChartProps extends ChartOptions, Pick<ChartFrameProps, 'thresholds'> {
  points: readonly ScatterPoint[];
  /** What the points are: "Crossing". */
  title: string;
  series: readonly ChartSeries[];
  x: ScatterAxis;
  y: ScatterAxis;
  /** The id of the chosen point. */
  selected?: string | null;
  onSelect?: (point: ScatterPoint) => void;
}

/** From here on a point is a dot without its shape, or the browser gets too many elements. */
const mostShapes = 400;

/** How far from a point the pointer may be, in pixels. */
const reach = 24;

const axisOf = (
  { label, min, max, format }: ScatterAxis,
  values: readonly number[],
  more: readonly number[],
): NumberAxis => {
  const [low, high] = extentOf(values, more) ?? [0, 1];
  return { type: 'number', title: label, min: min ?? low, max: max ?? high, format };
};

const isOn = (
  { min = Number.NEGATIVE_INFINITY, max = Number.POSITIVE_INFINITY }: ScatterAxis,
  value: number,
): boolean => Number.isFinite(value) && value >= min && value <= max;

/** Whether two numbers of the same things go together, and which things are far from the others. */
export function ScatterChart({
  points: ownPoints,
  title,
  series,
  x,
  y,
  selected = null,
  onSelect,
  thresholds,
  ...props
}: ScatterChartProps): React.ReactElement {
  // The keys go from left to right.
  const points = ownPoints
    .filter((point) => isOn(x, point.x) && isOn(y, point.y))
    .toSorted((one, other) => one.x - other.x);
  const { strings } = useDesign();
  const names = new Map(series.map(({ id, label }) => [id, label]));
  const seriesOf = (point: ScatterPoint): string => point.series ?? series[0]?.id ?? '';
  const findPlace = (at: { x: number; y: number }, plot: ChartPlot): ChartPlace | null => {
    const shown = new Set(plot.series.map(({ id }) => id));
    let nearest = reach;
    let place: ChartPlace | null = null;
    for (const [index, point] of points.entries()) {
      const distance = Math.hypot(plot.x.at(point.x) - at.x, plot.y.at(point.y) - at.y);
      if (distance >= nearest || !shown.has(seriesOf(point))) continue;
      nearest = distance;
      place = { index, series: seriesOf(point) };
    }
    return place;
  };
  return (
    <ChartFrame
      {...props}
      series={series}
      mark="point"
      x={axisOf(
        x,
        points.map((point) => point.x),
        [],
      )}
      y={axisOf(
        y,
        points.map((point) => point.y),
        (thresholds ?? []).map(({ value }) => value),
      )}
      places={points.map((point) => point.x)}
      thresholds={thresholds}
      crosshair={false}
      dots={(id, index) => (seriesOf(points[index]!) === id ? points[index]!.y : null)}
      findPlace={findPlace}
      seriesOf={(index) => seriesOf(points[index]!)}
      pointOf={({ index }, plot) => ({ x: plot.x.at(points[index]!.x), y: plot.y.at(points[index]!.y) })}
      onSelect={onSelect && (({ index }) => onSelect(points[index]!))}
      readout={{
        count: points.length,
        title,
        nameOf: (index) => points[index]!.label,
        // The colour says it to who sees it.
        noteOf: (index) => {
          const point = points[index]!;
          const notes = [
            series.length > 1 ? names.get(seriesOf(point)) : undefined,
            point.id === selected ? strings.chartSelected : undefined,
          ].filter(Boolean);
          return notes.length > 0 ? notes.join(', ') : undefined;
        },
        columns: [
          { id: 'x', label: x.label, format: x.format },
          { id: 'y', label: y.label, format: y.format },
        ],
        valueOf: (id, index) => points[index]![id === 'x' ? 'x' : 'y'],
      }}
    >
      {(plot) =>
        plot.series.map((one) => {
          const own = points.filter((point) => seriesOf(point) === one.id);
          const cloud = own.length > mostShapes;
          return (
            <SeriesMarks key={one.id} plot={plot} series={one}>
              {cloud ? (
                <PlotLines plot={plot}>
                  {/* A line of no length with round ends is a dot, and all of them are one element. */}
                  <path
                    d={own
                      .map((point) => `M${plot.x.at(point.x).toFixed(1)} ${plot.y.at(point.y).toFixed(1)}h0`)
                      .join('')}
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                    data-slot="scatter-cloud"
                  />
                </PlotLines>
              ) : null}
              {(cloud ? own.filter(({ id }) => id === selected) : own).map((point) => (
                <span
                  key={point.id}
                  data-slot="scatter-point"
                  data-selected={point.id === selected ? '' : undefined}
                  style={boxStyle(plot, { left: plot.x.at(point.x), top: plot.y.at(point.y), width: 0, height: 0 })}
                >
                  <SeriesShape color={one.color} slot="scatter-point-shape" />
                </span>
              ))}
            </SeriesMarks>
          );
        })
      }
    </ChartFrame>
  );
}
