import type { DropPlace } from './order';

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

export const dragProps = (
  drag: DragLines['drag'],
  key: string,
): { 'data-dragging'?: ''; 'data-target'?: ''; 'data-edge'?: DropPlace['side'] } => ({
  ...(drag?.key === key ? { 'data-dragging': '' } : {}),
  ...(drag?.place?.key === key ? { 'data-target': '', 'data-edge': drag.place.side } : {}),
});
