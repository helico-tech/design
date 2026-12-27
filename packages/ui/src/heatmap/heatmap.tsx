'use client';

import * as React from 'react';
import { ChartFrame, type ChartOptions } from '../chart-frame/chart-frame';
import { boxStyle, type ChartPlot } from '../chart-frame/plot';
import { extentOf } from '../core/chart/reduce';
import { stepCounts, stepEdges, stepFor, stepProps, type StepScale } from '../core/chart/steps';
import { numberFormatter, useLocale } from '../core/locale';
import { usePicked } from '../core/store';
import { FormattedNumber } from '../formatted-number/formatted-number';

export interface HeatmapPlace {
  row: number;
  column: number;
}

export interface HeatmapProps extends Omit<
  ChartOptions,
  'defaultHiddenSeries' | 'hiddenSeries' | 'onHiddenSeriesChange'
> {
  /** From left to right: hours, weeks. */
  columns: readonly string[];
  /** From top to bottom: days, groups of people. */
  rows: readonly string[];
  /** What the columns are: "Hour". The head of the first column of the table. */
  title: string;
  /** A list for each row. `null` is no value, as the weeks to come in a retention table. */
  values: readonly (readonly (number | null)[])[];
  /** `diverging` when there is a middle, such as no change, with more and less at both sides. */
  scale?: StepScale;
  /** The ends of the colours. Give the same ones to charts that people compare. */
  min?: number;
  max?: number;
  /** Of a `diverging` scale. */
  middle?: number;
  /** Writes the number in each cell. It shows only where a cell has room for it. */
  showValues?: boolean;
  format?: Intl.NumberFormatOptions;
  selected?: HeatmapPlace | null;
  onSelect?: (place: HeatmapPlace) => void;
}

/** Many numbers in rows and columns as colour, to find a pattern: hours of a week, groups by week. For exact numbers use `Table`. */
export function Heatmap({
  columns,
  rows,
  title,
  values,
  scale = 'sequential',
  min: ownMin,
  max: ownMax,
  middle = 0,
  showValues = false,
  format,
  selected = null,
  onSelect,
  ...props
}: HeatmapProps): React.ReactElement {
  const locale = useLocale();
  const [low, high] = extentOf(...values) ?? [0, 1];
  const range = { min: ownMin ?? low, max: ownMax ?? high, middle };
  const edges = stepEdges(scale, range);
  const write = numberFormatter(locale, { maximumSignificantDigits: 3, ...format });
  const rowIds = rows.map((_, index) => String(index));
  return (
    <ChartFrame
      {...props}
      // The colour of a cell is its value, and a row has none.
      mark={null}
      // The rows are what the up and down arrows go through.
      series={rows.map((label, index) => ({ id: rowIds[index]!, label }))}
      x={{ type: 'band', names: columns }}
      y={{ type: 'band', names: rows }}
      crosshair={false}
      dots={false}
      tooltip="one"
      findPlace={(point, plot) => {
        const [column, row] = [Math.round(plot.x.invert(point.x)), Math.round(plot.y.invert(point.y))];
        const isInside = column >= 0 && column < columns.length && row >= 0 && row < rows.length;
        return isInside ? { index: column, series: rowIds[row]! } : null;
      }}
      pointOf={({ index, series }, plot) => ({
        x: plot.x.at(index) + plot.x.band / 2,
        y: series === null ? null : plot.y.at(Number(series)),
      })}
      onSelect={
        onSelect &&
        (({ index, series }) => (series === null ? undefined : onSelect({ row: Number(series), column: index })))
      }
      readout={{
        count: columns.length,
        title,
        nameOf: (index) => columns[index]!,
        valueOf: (row, index) => values[Number(row)]?.[index],
        format,
      }}
      legendContent={
        <div data-slot="heatmap-scale">
          <span data-slot="heatmap-scale-label">{write.format(edges[0]!)}</span>
          {Array.from({ length: stepCounts[scale] }, (_, index) => (
            <span
              // oxlint-disable-next-line react/no-array-index-key -- The steps are their numbers.
              key={index}
              {...stepProps(scale, index + 1)}
              data-slot="heatmap-scale-step"
            />
          ))}
          <span data-slot="heatmap-scale-label">{write.format(edges.at(-1)!)}</span>
        </div>
      }
    >
      {(plot) => (
        <>
          {rows.flatMap((_, row) =>
            columns.map((__, column) => {
              const value = values[row]?.[column];
              const step = stepFor(value, scale, range);
              const [width, height] = [plot.x.band, plot.y.band];
              return (
                <span
                  // oxlint-disable-next-line react/no-array-index-key -- A cell is its place.
                  key={`${row} ${column}`}
                  {...stepProps(scale, step)}
                  data-slot="heatmap-cell"
                  data-empty={step === null ? '' : undefined}
                  data-selected={selected?.row === row && selected.column === column ? '' : undefined}
                  style={boxStyle(plot, {
                    left: plot.x.at(column) - width / 2,
                    top: plot.y.at(row) - height / 2,
                    width,
                    height,
                  })}
                >
                  {showValues && step !== null ? (
                    <span data-slot="heatmap-value">
                      <FormattedNumber value={value} format={format} />
                    </span>
                  ) : null}
                </span>
              );
            }),
          )}
          <CellCursor plot={plot} />
        </>
      )}
    </ChartFrame>
  );
}

/** The frame around the cell that the pointer or the keys are at, or around the whole column. The cells do not draw again. */
function CellCursor({ plot }: { plot: ChartPlot }): React.ReactElement | null {
  const place = usePicked(plot.cursor, (value) => value.place);
  if (!place) return null;
  const { width, height } = plot;
  const row = place.series === null ? null : Number(place.series);
  return (
    <span
      data-slot="heatmap-cursor"
      style={boxStyle(plot, {
        left: plot.x.at(place.index) - plot.x.band / 2,
        top: row === null ? 0 : plot.y.at(row) - plot.y.band / 2,
        width: Math.min(width, plot.x.band),
        height: row === null ? height : plot.y.band,
      })}
    />
  );
}
