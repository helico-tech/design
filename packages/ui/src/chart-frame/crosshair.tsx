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
  /** How much of that axis a place takes, as a name or a bucket does. */
  spanOf: (value: number) => readonly [from: number, to: number];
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
export function Crosshair({
  plot,
  along,
  valueAt,
  spanOf,
  range,
  line: hasLine,
  dotOf,
}: CrosshairProps): React.ReactElement {
  const line = React.useRef<HTMLDivElement>(null);
  const area = React.useRef<HTMLDivElement>(null);
  const dots = React.useRef(new Map<string, HTMLElement>());
  const scale = plot[along];
  const other = plot[along === 'x' ? 'y' : 'x'];
  const { cursor } = plot;
  const [start, end] = spanOf(valueAt(0));
  const isWide = end > start;
  const lengthOf = along === 'x' ? 'width' : 'height';

  React.useLayoutEffect(() => {
    /** On both sides of the middle, or from one place to another. */
    const span = (element: HTMLElement, from: number, to: number): void => {
      const near = Math.max(0, Math.min(from, to));
      const length = Math.min(plot[lengthOf], Math.max(from, to)) - near;
      element.style[along === 'x' ? 'left' : 'top'] = `${near}px`;
      element.style[lengthOf] = `${length}px`;
    };
    /** From the start of one place to the end of the other, whichever comes first. */
    const pixelsOf = (one: number, last: number): [number, number] => {
      const ends = [...spanOf(one), ...spanOf(last)];
      return [scale.at(Math.min(...ends)), scale.at(Math.max(...ends))];
    };
    const update = (): void => {
      const { at, place, drag } = cursor.get();
      const isInside = at !== null && at >= scale.min && at <= scale.max;
      if (line.current) {
        line.current.hidden = !isInside;
        if (isInside) span(line.current, ...pixelsOf(at, at));
      }
      for (const [id, dot] of dots.current) {
        const value = place && isInside ? dotOf?.(id, place.index) : null;
        // `min` and `max` of the app may leave a value out.
        const isShown = value !== null && value !== undefined && value >= other.min && value <= other.max;
        dot.hidden = !isShown;
        if (!isShown || !place) continue;
        const [first, second] = [scale.at(valueAt(place.index)), other.at(value)];
        const [x, y] = along === 'x' ? [first, second] : [second, first];
        dot.style.transform = `translate(${x}px, ${y}px)`;
      }
      // The app has said where its part begins and ends. Of names it only gave the numbers.
      const shown = drag || (range && scale.band > 0) ? pixelsOf(...(drag ?? range!)) : range?.map(scale.at);
      if (area.current) {
        // Time goes on in a chart that is live, and then the part is not in view any more.
        const isSeen = shown !== undefined && Math.max(...shown) >= 0 && Math.min(...shown) <= plot[lengthOf];
        area.current.hidden = !isSeen;
        if (isSeen) span(area.current, shown[0]!, shown[1]!);
        area.current.toggleAttribute('data-dragging', drag !== null);
      }
    };
    update();
    return cursor.subscribe(update);
  }, [cursor, plot, scale, other, along, lengthOf, valueAt, spanOf, range, dotOf]);

  return (
    <>
      <div ref={area} hidden data-slot="chart-range" data-axis={along} />
      {hasLine ? (
        <div ref={line} hidden data-slot="chart-crosshair" data-axis={along} data-band={isWide ? '' : undefined} />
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
