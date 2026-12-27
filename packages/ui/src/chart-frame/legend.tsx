'use client';

import type * as React from 'react';
import type { SeriesColor } from '../core/chart/series';
import { SeriesShape } from '../core/chart/shape';
import { hasContent } from '../core/has-content';
import type { chartFrameSpec } from './chart-frame.spec';
import type { ChartCursor } from './cursor';

export type ChartMark = (typeof chartFrameSpec.axes.mark)[number];

export interface ChartSeries {
  id: string;
  label: string;
  /**
   * Leave it out: a series then has the colour of its place in the list, and keeps it when others are hidden. Give `danger`
   * or another status only when the data means that, such as errors.
   */
  color?: SeriesColor;
  /** After its name in the legend: a total, a share or the last value. */
  value?: React.ReactNode;
}

export interface DrawnSeries extends ChartSeries {
  color: SeriesColor;
  /** `null` when a colour says how much and not which series: then the words have no key. */
  mark: ChartMark | null;
}

/** The sign of a series, as it looks in the chart. */
export function ChartKey({ color, mark }: Pick<DrawnSeries, 'color'> & { mark: ChartMark }): React.ReactElement {
  return (
    <span data-slot="chart-key" data-color={color} data-mark={mark} aria-hidden="true">
      {mark === 'line' || mark === 'point' ? <SeriesShape color={color} slot="chart-key-shape" /> : null}
    </span>
  );
}

export interface ChartLegendProps {
  label: string;
  series: readonly DrawnSeries[];
  hidden: readonly string[];
  /** Without it the names are only names. */
  onHiddenChange: ((hidden: string[]) => void) | undefined;
  cursor: ChartCursor;
}

/** The names of the series. A press hides one, and the pointer or the focus lets the others step back. */
export function ChartLegend({ label, series, hidden, onHiddenChange, cursor }: ChartLegendProps): React.ReactElement {
  const leave = (): void => cursor.set({ legend: null });
  return (
    <ul data-slot="chart-legend" role="list" aria-label={label}>
      {series.map(({ id, label: name, value, color, mark }) => {
        const isHidden = hidden.includes(id);
        const content = (
          <>
            {mark ? <ChartKey color={color} mark={mark} /> : null}
            <span data-slot="chart-legend-label">{name}</span>
            {hasContent(value) ? <span data-slot="chart-legend-value">{value}</span> : null}
          </>
        );
        const enter = (): void => cursor.set({ legend: isHidden ? null : id });
        return (
          <li key={id}>
            {onHiddenChange ? (
              <button
                type="button"
                aria-pressed={!isHidden}
                onClick={() => {
                  onHiddenChange(isHidden ? hidden.filter((other) => other !== id) : [...hidden, id]);
                  cursor.set({ legend: isHidden ? id : null });
                }}
                onPointerEnter={enter}
                onPointerLeave={leave}
                onFocus={enter}
                onBlur={leave}
                data-slot="chart-legend-item"
                data-struck={isHidden ? '' : undefined}
              >
                {content}
              </button>
            ) : (
              <span data-slot="chart-legend-item">{content}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
