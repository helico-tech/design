import * as React from 'react';
import { type DropPlace, sideAt } from './order';
import type { DragLines, DragLinesOptions } from './reorder';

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
        if (
          event.clientX < area.left ||
          event.clientX > area.right ||
          event.clientY < area.top ||
          event.clientY > area.bottom
        )
          return null;
        for (const [key, element] of lines) {
          const rect = element.getBoundingClientRect();
          if (event.clientY < rect.top || event.clientY > rect.bottom || key === id) continue;
          return { key, side: sideAt((event.clientY - rect.top) / rect.height, false) };
        }
        return null;
      };
      const start = (event: Event): void => {
        if (!(event instanceof PointerEvent) || !event.isPrimary || event.button !== 0 || active) return;
        const { pointerId, clientY: startY } = event;
        let moving = false;
        active = new AbortController();
        const options = { signal: active.signal };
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
            setDrag({ key: id, place: target(move) });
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
            active?.abort();
            active = undefined;
            setDrag(null);
          },
          options,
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
