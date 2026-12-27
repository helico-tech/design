'use client';

import * as React from 'react';
import { SeriesShape } from '../core/chart/shape';
import type { ChartPlot } from './plot';

export interface CrosshairProps {
  plot: ChartPlot;
  /** The axis with the places. */
  along: 'x' | 'y';
  /** The value of an index on that axis. */
  valueAt: (index: number) => number;
  /** The range that the app shows as chosen, in the unit of the data. */
  range: readonly [from: number, to: number] | null | undefined;
  /** Whether there is one: a chart may show the place in another way. */
  line: boolean;
  /** Where the dot of a series stands on the other axis, in the unit of the data. */
  dotOf: ((series: string, index: number) => number | null | undefined) | undefined;
}

/**
 * The line at the pointer, the dots on it and the part that people choose. They move with every move of the pointer, so React
 * makes them once and this puts them in their place.
 */
export function Crosshair({ plot, along, valueAt, range, line: hasLine, dotOf }: CrosshairProps): React.ReactElement {
  const line = React.useRef<HTMLDivElement>(null);
  const area = React.useRef<HTMLDivElement>(null);
  const dots = React.useRef(new Map<string, HTMLElement>());
  const scale = plot[along];
  const other = plot[along === 'x' ? 'y' : 'x'];
  const { cursor } = plot;

  React.useLayoutEffect(() => {
    /** On both sides of the middle, or from one place to another. */
    const span = (element: HTMLElement, from: number, to: number): void => {
      const size = along === 'x' ? plot.width : plot.height;
      const start = Math.max(0, Math.min(from, to));
      const length = Math.min(size, Math.max(from, to)) - start;
      element.style[along === 'x' ? 'left' : 'top'] = `${start}px`;
      element.style[along === 'x' ? 'width' : 'height'] = `${length}px`;
    };
    const update = (): void => {
      const { at, place, drag } = cursor.get();
      const isInside = at !== null && at >= scale.min && at <= scale.max;
      if (line.current) {
        line.current.hidden = !isInside;
        if (isInside) span(line.current, scale.at(at) - scale.band / 2, scale.at(at) + scale.band / 2);
      }
      for (const [id, dot] of dots.current) {
        const value = place && isInside ? dotOf?.(id, place.index) : null;
        const isShown = value !== null && value !== undefined && Number.isFinite(value);
        dot.hidden = !isShown;
        if (!isShown || !place) continue;
        const [first, second] = [scale.at(valueAt(place.index)), other.at(value)];
        const [x, y] = along === 'x' ? [first, second] : [second, first];
        dot.style.transform = `translate(${x}px, ${y}px)`;
      }
      const shown = drag ?? range ?? null;
      if (area.current) {
        area.current.hidden = shown === null;
        if (shown) span(area.current, scale.at(shown[0]), scale.at(shown[1]));
        area.current.toggleAttribute('data-dragging', drag !== null);
      }
    };
    update();
    return cursor.subscribe(update);
  }, [cursor, plot, scale, other, along, valueAt, range, dotOf]);

  return (
    <>
      <div ref={area} hidden data-slot="chart-range" data-axis={along} />
      {hasLine ? (
        <div
          ref={line}
          hidden
          data-slot="chart-crosshair"
          data-axis={along}
          data-band={scale.band > 0 ? '' : undefined}
        />
      ) : null}
      {dotOf
        ? plot.series.map(({ id, color }) => (
            <span
              key={id}
              ref={(element) => {
                if (!element) return;
                dots.current.set(id, element);
                return () => void dots.current.delete(id);
              }}
              hidden
              data-slot="chart-dot"
              data-color={color}
            >
              <SeriesShape color={color} slot="chart-dot-shape" />
            </span>
          ))
        : null}
    </>
  );
}
