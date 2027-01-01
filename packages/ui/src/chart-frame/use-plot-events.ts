import * as React from 'react';
import { nearestTo } from '../core/chart/reduce';
import { type ChartPlace, noCursor } from './cursor';
import type { ChartPlot } from './plot';

interface PlotEventOptions {
  plot: ChartPlot | null;
  along: 'x' | 'y';
  mirrored: boolean;
  count: number;
  /** The place on the axis of an index. */
  valueAt: (index: number) => number;
  places: ArrayLike<number> | undefined;
  findPlace: ((point: { x: number; y: number }, plot: ChartPlot) => ChartPlace | null) | undefined;
  /** When a place is a series, as a slice is. */
  seriesOf: ((index: number) => string) | undefined;
  /** Not of a hidden series, and not before or after what the axis shows. */
  isSeen: (index: number) => boolean;
  chosen: readonly [number, number] | null;
  onRangeChange: ((range: [from: number, to: number] | null) => void) | undefined;
  onSelect: ((place: ChartPlace) => void) | undefined;
}

type PlotEvents = Pick<
  React.HTMLAttributes<HTMLDivElement>,
  'onBlur' | 'onKeyDown' | 'onPointerCancel' | 'onPointerDown' | 'onPointerLeave' | 'onPointerMove' | 'onPointerUp'
>;

const order = (one: number, other: number): [number, number] => [Math.min(one, other), Math.max(one, other)];

/** What the pointer and the keys do in a plot. They only move the cursor, and that draws nothing of the data again. */
export function usePlotEvents({
  plot,
  along,
  mirrored,
  count,
  valueAt,
  places,
  findPlace,
  seriesOf,
  isSeen,
  chosen,
  onRangeChange,
  onSelect,
}: PlotEventOptions): PlotEvents {
  const pressed = React.useRef<{ at: number; pixel: number } | null>(null);
  if (!plot || count === 0) return {};
  const { cursor } = plot;
  const canChoose = onRangeChange !== undefined;

  const isThere = (index: number): boolean => index >= 0 && index < count && isSeen(index);
  /** The first one that people see, from `start` on. */
  const seenFrom = (start: number, step: number): number | null => {
    for (let index = start; index >= 0 && index < count; index += step) if (isSeen(index)) return index;
    return null;
  };

  const at = (event: React.PointerEvent<HTMLElement>): { place: ChartPlace | null; pixel: number } => {
    const { left, top } = event.currentTarget.getBoundingClientRect();
    const point = { x: event.clientX - left, y: event.clientY - top };
    const pixel = point[along];
    if (findPlace) return { place: findPlace(point, plot), pixel };
    const value = plot[along].invert(pixel);
    const nearest = places ? nearestTo(places, value) : Math.min(count - 1, Math.max(0, Math.round(value)));
    // At the edge the nearest one can be outside, and then it is the one beside it.
    const index = nearest === null ? undefined : [nearest, nearest - 1, nearest + 1].find(isThere);
    return { place: index === undefined ? null : { index, series: seriesOf?.(index) ?? null }, pixel };
  };
  const show = (place: ChartPlace | null, via: 'keys' | 'pointer'): void => {
    const before = cursor.get().place;
    const isSame = before?.index === place?.index && before?.series === place?.series;
    cursor.set({ place: isSame ? before : place, at: place ? valueAt(place.index) : null, via });
  };
  const clear = (): void => {
    pressed.current = null;
    cursor.set({ place: noCursor.place, at: null, drag: null, via: 'pointer' });
  };

  return {
    onPointerMove(event) {
      const { place, pixel } = at(event);
      show(place, 'pointer');
      const start = pressed.current;
      // A finger that goes sideways reads the values, and one that goes up scrolls the page. Only a mouse or pen chooses.
      if (!start || !place || !canChoose || event.pointerType === 'touch') return;
      if (cursor.get().drag === null && Math.abs(pixel - start.pixel) < 4) return;
      cursor.set({ drag: [start.at, valueAt(place.index)] });
    },
    onPointerDown(event) {
      if (event.button !== 0) return;
      const { place, pixel } = at(event);
      show(place, 'pointer');
      if (!place) return;
      pressed.current = { at: valueAt(place.index), pixel };
      if (canChoose && event.pointerType !== 'touch') event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerUp() {
      const start = pressed.current;
      const { drag, place, at: now } = cursor.get();
      pressed.current = null;
      cursor.set({ drag: null });
      if (drag && drag[0] !== drag[1]) onRangeChange?.(order(...drag));
      // A hand that moved a little and came back to the same place has pressed it. One that ends at another place has not:
      // that is a finger that reads, or a mouse that changed its mind. New values may have given the place another index.
      else if (start && place && now === start.at) onSelect?.(place);
    },
    onPointerLeave(event) {
      if (event.pointerType === 'touch') {
        // A finger covers what it points at, so people read when it is gone. Until they press something else.
        const own = event.currentTarget;
        const stop = ({ target }: PointerEvent): void => {
          if (!own.contains(target as Node)) clear();
        };
        document.addEventListener('pointerdown', stop, { once: true, capture: true });
        return;
      }
      if (cursor.get().via === 'pointer' && !cursor.get().drag) clear();
    },
    onPointerCancel: clear,
    onBlur(event) {
      // When people go to another window the plot still has the focus, and they come back to the same place.
      if (document.activeElement !== event.currentTarget) clear();
    },
    onKeyDown(event) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const { place, drag } = cursor.get();
      const index = place && place.index < count ? place.index : null;
      const names = plot.series.map(({ id }) => id);
      const go = (to: number, step: 1 | -1): void => {
        const start = Math.min(count - 1, Math.max(0, to));
        const next = seenFrom(start, step) ?? seenFrom(start, -step);
        if (next === null) return;
        if (event.shiftKey && canChoose) {
          cursor.set({ drag: [drag?.[0] ?? valueAt(index ?? next), valueAt(next)] });
        } else if (drag) cursor.set({ drag: null });
        show({ index: next, series: seriesOf ? seriesOf(next) : (place?.series ?? null) }, 'keys');
      };
      /** Through the series, and between the last and the first one all of them. */
      const choose = (step: 1 | -1): void => {
        if (seriesOf) return go(index === null ? (step > 0 ? 0 : count - 1) : index + step, step);
        const all = [null, ...names];
        const now = all.indexOf(place?.series ?? null);
        const series = all[(now + step + all.length) % all.length] ?? null;
        const own = index ?? seenFrom(0, 1);
        if (own !== null) show({ index: own, series }, 'keys');
      };
      // What an arrow does follows what people see.
      const forward = along === 'x' ? (mirrored ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
      const back = along === 'x' ? (mirrored ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
      const [nextSeries, previousSeries] =
        along === 'x' ? (['ArrowDown', 'ArrowUp'] as const) : (['ArrowRight', 'ArrowLeft'] as const);
      const actions: Partial<Record<string, () => void>> = {
        [forward]: () => go(index === null ? 0 : index + 1, 1),
        [back]: () => go(index === null ? count - 1 : index - 1, -1),
        [nextSeries]: () => choose(1),
        [previousSeries]: () => choose(-1),
        Home: () => go(0, 1),
        End: () => go(count - 1, -1),
        PageDown: () => go((index ?? (seenFrom(0, 1) ?? 0) - 1) + 10, 1),
        PageUp: () => go((index ?? (seenFrom(count - 1, -1) ?? 0) + 1) - 10, -1),
        Enter: () => {
          if (drag) cursor.set({ drag: null });
          if (drag && drag[0] !== drag[1]) onRangeChange?.(order(...drag));
          else if (place) onSelect?.(place);
        },
      };
      if (event.key === 'Escape') {
        // The button of the mouse may still be down, and letting go of it chooses nothing now.
        pressed.current = null;
        // One thing at a time, and the dialog around the chart only when there is nothing left here.
        if (drag) cursor.set({ drag: null });
        else if (place) clear();
        else if (chosen && canChoose) onRangeChange(null);
        else return;
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      const action = actions[event.key];
      if (!action) return;
      event.preventDefault();
      action();
    },
  };
}
