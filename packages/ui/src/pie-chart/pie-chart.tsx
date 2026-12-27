'use client';

import type * as React from 'react';
import { ChartFrame, type ChartOptions } from '../chart-frame/chart-frame';
import { cutStyle, SeriesMarks } from '../chart-frame/plot';
import type { SeriesColor } from '../core/chart/series';
import { hasContent } from '../core/has-content';
import { useDesign } from '../design/provider';
import { FormattedNumber } from '../formatted-number/formatted-number';
import { arcPoints, foldSlices, sliceAt, sliceEnds } from './arcs';
import type { pieChartSpec } from './pie-chart.spec';

export interface PieSlice {
  id: string;
  label: string;
  /** Zero or more. Something below zero is no part of a whole, and is left out. */
  value: number;
  color?: SeriesColor;
}

export interface PieChartProps extends ChartOptions {
  slices: readonly PieSlice[];
  /** What the slices are: "Ticket". */
  title: string;
  /** What they count: "Sold". */
  valueLabel: string;
  shape?: (typeof pieChartSpec.axes.shape)[number];
  /** In the hole of a `donut`: the whole, or the one number that matters. */
  center?: React.ReactNode;
  /** The rest becomes one slice "Other". More than six nobody can tell apart. */
  maxSlices?: number;
  format?: Intl.NumberFormatOptions;
  /** The id of the chosen slice. */
  selected?: string | null;
  /** Not for "Other": that is no slice of the app. */
  onSelect?: (id: string) => void;
}

const other = 'other slices';

/** The parts of one whole, when there are few of them. To compare amounts with each other use `BarChart`: a length is easier to read than an angle. */
export function PieChart({
  slices: ownSlices,
  title,
  valueLabel,
  shape = 'pie',
  center,
  maxSlices = 6,
  format,
  selected = null,
  onSelect,
  legend = 'bottom',
  ...props
}: PieChartProps): React.ReactElement {
  const { strings, direction } = useDesign();
  const slices = foldSlices(ownSlices, maxSlices, { id: other, label: strings.chartOther, value: 0, color: 'gray' });
  const ends = sliceEnds(slices.map(({ value }) => value));
  const share = (index: number): number => (ends[index] ?? 0) - (ends[index - 1] ?? 0);
  const isMirrored = direction === 'rtl';
  const percent: Intl.NumberFormatOptions = { style: 'percent', maximumFractionDigits: 1 };
  return (
    <ChartFrame
      {...props}
      legend={legend}
      mark="bar"
      series={slices.map(({ id, label, color }, index) => ({
        id,
        label,
        color,
        // Beside the name and not on the slice: there it would have no room or no contrast.
        value: <FormattedNumber value={share(index)} format={percent} />,
      }))}
      crosshair={false}
      dots={false}
      seriesOf={(index) => slices[index]!.id}
      findPlace={(point, { width, height }) => {
        const index = sliceAt(ends, {
          x: ((point.x - width / 2) / (Math.min(width, height) / 2)) * (isMirrored ? -1 : 1),
          y: (point.y - height / 2) / (Math.min(width, height) / 2),
        });
        return index === null ? null : { index, series: slices[index]!.id };
      }}
      pointOf={({ index }, { width, height }) => {
        const angle = ((ends[index - 1] ?? 0) + (ends[index] ?? 0)) * Math.PI;
        const radius = (Math.min(width, height) / 2) * 0.8;
        const x = Math.sin(angle) * radius * (isMirrored ? -1 : 1);
        return { x: width / 2 + x, y: height / 2 - Math.cos(angle) * radius };
      }}
      onSelect={
        onSelect &&
        (({ index }) => {
          const { id } = slices[index]!;
          if (id !== other) onSelect(id);
        })
      }
      readout={{
        count: slices.length,
        title,
        nameOf: (index) => slices[index]!.label,
        columns: [
          { id: 'value', label: valueLabel, format },
          { id: 'share', label: strings.chartShare, format: percent },
        ],
        valueOf: (id, index) => (id === 'value' ? slices[index]!.value : share(index)),
      }}
    >
      {(plot) => (
        <div data-slot="pie-chart" data-shape={shape}>
          {/* A design cuts the hole of a donut out of this one, and the words in the middle stay whole. */}
          <div data-slot="pie-chart-disc">
            {plot.series.map((one, index) => (
              <SeriesMarks key={one.id} plot={plot} series={one}>
                <div
                  data-slot="pie-chart-slice"
                  data-selected={one.id === selected ? '' : undefined}
                  style={cutStyle(
                    { width: 1, height: 1 },
                    arcPoints(ends[index - 1] ?? 0, ends[index]!, slices.length > 1).map(([x, y]) => [
                      0.5 + (isMirrored ? -x : x) / 2,
                      0.5 + y / 2,
                    ]),
                  )}
                />
              </SeriesMarks>
            ))}
          </div>
          {shape === 'donut' && hasContent(center) ? <div data-slot="pie-chart-center">{center}</div> : null}
        </div>
      )}
    </ChartFrame>
  );
}
