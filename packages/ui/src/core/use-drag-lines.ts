import {
  draggable,
  dropTargetForElements,
  type ElementDropTargetEventBasePayload,
} from '@atlaskit/pragmatic-drag-and-drop/element/adapter';
import * as React from 'react';
import { type DropPlace, sideAt } from './order';

export interface DragLinesOptions {
  /** Around the lines. The list as a whole takes the drop, so nothing is added to the page for each line. */
  root: HTMLElement | null;
  orientation?: 'horizontal' | 'vertical';
  direction?: 'ltr' | 'rtl';
  /** For a tree. */
  canGoInside?: (key: string) => boolean;
  canDrop?: (key: string, place: DropPlace) => boolean;
  onDrop: (key: string, place: DropPlace) => void;
}

export interface DragLines {
  /** What people drag now, and where it would land. */
  drag: { key: string; place: DropPlace | null } | null;
  /** For an effect of each line that can move. `handle` is the only part to drag it by. Returns what ends it. */
  makeDraggable: (key: string, element: HTMLElement, handle?: Element | null) => () => void;
  /** For an effect of each line that others can land on. */
  addLine: (key: string, element: HTMLElement) => () => void;
}

/** What people press to do something else, and must not drag a whole line by. */
const controls = 'a, button, input, select, textarea, [contenteditable]';

/**
 * Drags lines within one list, with the mouse, or with a finger that holds. A drag alone is never enough: the same must
 * also be in a menu and on the keys, see `DragHandle`. Lines that stay in the page while they are dragged, or a virtual
 * list ends the drag: give the key to `keep` of `useVirtualLines`.
 */
export function useDragLines(options: DragLinesOptions): DragLines {
  const { root } = options;
  const [drag, setDrag] = React.useState<DragLines['drag']>(null);
  const latest = React.useRef(options);
  React.useLayoutEffect(() => {
    latest.current = options;
  });
  const [list] = React.useState(() => ({ lines: new Map<string, HTMLElement>() }));

  React.useEffect(() => {
    if (!root) return;
    const placeOf = ({ source, location }: ElementDropTargetEventBasePayload): DropPlace | null => {
      const { orientation = 'vertical', direction = 'ltr', canGoInside, canDrop } = latest.current;
      const { clientX, clientY } = location.current.input;
      const moved = String(source.data['key']);
      // Beside each other, one that stays in view can lie on another one. Something of the package itself can lie on both.
      const under =
        orientation === 'horizontal'
          ? (document
              .elementsFromPoint(clientX, clientY)
              .find((one) => [...list.lines.values()].some((line) => line.contains(one))) ?? null)
          : null;
      for (const [key, element] of list.lines) {
        const box = element.getBoundingClientRect();
        const isOver =
          orientation === 'vertical' ? clientY >= box.top && clientY < box.bottom : element.contains(under);
        if (!isOver) continue;
        const across = (clientX - box.left) / box.width;
        const at =
          orientation === 'vertical' ? (clientY - box.top) / box.height : direction === 'rtl' ? 1 - across : across;
        const place = { key, side: sideAt(at, canGoInside?.(key) ?? false) };
        return key !== moved && (canDrop?.(moved, place) ?? true) ? place : null;
      }
      return null;
    };
    return dropTargetForElements({
      element: root,
      canDrop: ({ source }) => source.data['list'] === list,
      onDrag: (event) => {
        const place = placeOf(event);
        setDrag((before) =>
          before?.place?.key === place?.key && before?.place?.side === place?.side
            ? before
            : { key: String(event.source.data['key']), place },
        );
      },
      onDragLeave: ({ source }) => setDrag({ key: String(source.data['key']), place: null }),
      onDrop: (event) => {
        const place = placeOf(event);
        setDrag(null);
        if (place) latest.current.onDrop(String(event.source.data['key']), place);
      },
    });
  }, [root, list]);

  const makeDraggable = React.useCallback<DragLines['makeDraggable']>(
    (key, element, handle) =>
      draggable({
        element,
        ...(handle ? { dragHandle: handle } : {}),
        canDrag: ({ input }) =>
          handle ? true : !document.elementFromPoint(input.clientX, input.clientY)?.closest(controls),
        getInitialData: () => ({ list, key }),
        onDragStart: () => setDrag({ key, place: null }),
        // Also after Escape, and when it lands outside of the list.
        onDrop: () => setDrag(null),
      }),
    [list],
  );
  const addLine = React.useCallback<DragLines['addLine']>(
    (key, element) => {
      list.lines.set(key, element);
      return () => {
        if (list.lines.get(key) === element) list.lines.delete(key);
      };
    },
    [list],
  );
  return { drag, makeDraggable, addLine };
}

/** The attributes of a line for the spec states `dragging` and `target`, and its attribute `edge`. */
export const dragProps = (
  drag: DragLines['drag'],
  key: string,
): { 'data-dragging'?: ''; 'data-target'?: ''; 'data-edge'?: DropPlace['side'] } => ({
  ...(drag?.key === key ? { 'data-dragging': '' } : {}),
  ...(drag?.place?.key === key ? { 'data-target': '', 'data-edge': drag.place.side } : {}),
});
