import * as React from 'react';
import { type DropPlace, sideAt } from './order';
import type { DragLines, DragLinesOptions } from './reorder';
import { scrollParent } from './scroll-parent';

/** Reorders a short vertical list without pulling tree and board drag-and-drop into the main entry. */
export function usePointerReorder({ root, onDrop }: DragLinesOptions): DragLines {
  const [lines] = React.useState(() => new Map<string, HTMLElement>());
  const [drag, setDrag] = React.useState<DragLines['drag']>(null);
  const drop = React.useRef(onDrop);
  React.useLayoutEffect(() => {
    drop.current = onDrop;
  }, [onDrop]);
  const addLine = React.useCallback(
    (id: string, element: HTMLElement) => {
      lines.set(id, element);
      return () => {
        lines.delete(id);
      };
    },
    [lines],
  );

  const makeDraggable = React.useCallback(
    (id: string, _element: HTMLElement, handle?: Element | null) => {
      if (!root || !handle) return () => undefined;
      let active: AbortController | undefined;
      const target = (event: PointerEvent): DropPlace | null => {
        const area = root.getBoundingClientRect();
        const y = event.clientY;
        if (event.clientX < area.left || event.clientX > area.right || y < area.top - 16 || y > area.bottom + 16)
          return null;
        let nearest: DropPlace | null = null;
        let distance = Infinity;
        for (const [key, element] of lines) {
          const rect = element.getBoundingClientRect();
          if (key === id && y >= rect.top && y <= rect.bottom) return null;
          if (key === id) continue;
          const gap = Math.max(rect.top - y, y - rect.bottom, 0);
          if (gap >= distance) continue;
          distance = gap;
          nearest = { key, side: sideAt((y - rect.top) / rect.height, false) };
        }
        return nearest;
      };
      const start = (event: Event): void => {
        if (!(event instanceof PointerEvent) || !event.isPrimary || event.button !== 0 || active) return;
        const { pointerId, clientY: startY } = event;
        let moving = false;
        active = new AbortController();
        const options = { signal: active.signal };
        const viewport = scrollParent(root);
        let cursor = event;
        let frame = 0;
        const scroll = (): void => {
          if (!viewport) return;
          const box =
            viewport === document.scrollingElement
              ? { top: 0, bottom: document.documentElement.clientHeight }
              : viewport.getBoundingClientRect();
          const y = cursor.clientY;
          if (y < box.top || y > box.bottom) return;
          const margin = Math.min(32, (box.bottom - box.top) / 4);
          const step = y < box.top + margin ? -8 : y > box.bottom - margin ? 8 : 0;
          if (!step) return;
          const before = viewport.scrollTop;
          viewport.scrollBy({ top: step, behavior: 'instant' });
          if (viewport.scrollTop === before) return;
          setDrag({ key: id, place: target(cursor) });
          frame = requestAnimationFrame(scroll);
        };
        options.signal.addEventListener('abort', () => cancelAnimationFrame(frame), { once: true });
        const end = (up: PointerEvent): void => {
          if (up.pointerId !== pointerId) return;
          active?.abort();
          active = undefined;
          if (!moving) return;
          setDrag(null);
          const place = up.type === 'pointerup' ? target(up) : null;
          if (place) drop.current(id, place);
        };
        window.addEventListener(
          'pointermove',
          (move) => {
            if (move.pointerId !== pointerId) return;
            if (!moving) {
              if (Math.abs(move.clientY - startY) < 5) return;
              moving = true;
              // The click of a drag belongs to the wrapper, not to the button that opens the Move menu.
              handle.setPointerCapture(pointerId);
            }
            cursor = move;
            setDrag({ key: id, place: target(move) });
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(scroll);
          },
          options,
        );
        window.addEventListener('pointerup', end, options);
        window.addEventListener('pointercancel', end, options);
        window.addEventListener(
          'keydown',
          (key) => {
            if (key.key !== 'Escape' || !moving) return;
            key.preventDefault();
            key.stopPropagation();
            active?.abort();
            active = undefined;
            setDrag(null);
          },
          { ...options, capture: true },
        );
      };
      handle.addEventListener('pointerdown', start);
      return () => {
        if (active) {
          active.abort();
          setDrag(null);
        }
        handle.removeEventListener('pointerdown', start);
      };
    },
    [root, lines],
  );

  return { drag, makeDraggable, addLine };
}
