'use client';

import * as React from 'react';
import { useDesign } from '../design/provider';

export interface DividerProps extends Omit<React.ComponentProps<'div'>, 'children' | 'role'> {
  /** The `data-slot` of the component that it is a part of. */
  slot: string;
  label: string;
  /** Of the line. A `vertical` one stands between two things beside each other. */
  orientation?: 'horizontal' | 'vertical';
  /** Where the thing stands that gets this size: before the line, or after it. */
  side: 'end' | 'start';
  /** Pixels. */
  size: number;
  range: readonly [min: number, max: number];
  /** `null` goes back to the size of the design. */
  onResize: (size: number | null) => void;
  onDraggingChange?: (dragging: boolean) => void;
  /** Enter folds it, and opens it again. */
  onFold?: () => void;
  /** `false` when the keys have another way to do the same, which the app must have then. Nobody hears the line. */
  focusable?: boolean;
}

const keyboardStep = 16;

/** The edge of something with a size. Drag it, use the arrow keys, or double-click to go back to the size of the design. */
export function Divider({
  slot,
  label,
  orientation = 'vertical',
  side,
  size,
  range: [min, max],
  onResize,
  onDraggingChange,
  onFold,
  focusable = true,
  ...props
}: DividerProps): React.ReactElement {
  const { direction } = useDesign();
  const [drag, setDrag] = React.useState<{ from: number; size: number } | null>(null);
  const isVertical = orientation === 'vertical';
  // +1 when moving right or down makes it larger.
  const growth = (side === 'start' ? 1 : -1) * (isVertical && direction === 'rtl' ? -1 : 1);
  const placeOf = (event: React.PointerEvent): number => (isVertical ? event.clientX : event.clientY);

  const resize = (next: number): void => onResize(Math.round(Math.min(max, Math.max(min, next))));
  const endDrag = (): void => {
    if (!drag) return;
    setDrag(null);
    onDraggingChange?.(false);
  };
  const role: React.AriaAttributes & Pick<React.HTMLAttributes<HTMLElement>, 'role' | 'tabIndex'> = focusable
    ? {
        // A separator that can be focused and moved is a widget (ARIA window splitter). `<hr>` cannot be one.
        role: 'separator',
        tabIndex: 0,
        'aria-orientation': orientation,
        'aria-label': label,
        'aria-valuemin': min,
        'aria-valuemax': max,
        'aria-valuenow': size,
      }
    : { 'aria-hidden': true };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Without a role it is only for a pointer.
    <div
      {...role}
      {...props}
      data-slot={slot}
      data-side={side}
      data-dragging={drag ? '' : undefined}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setDrag({ from: placeOf(event), size });
        onDraggingChange?.(true);
      }}
      onPointerMove={(event) => {
        if (drag) resize(drag.size + (placeOf(event) - drag.from) * growth);
      }}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDoubleClick={() => onResize(null)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && onFold) {
          event.preventDefault();
          onFold();
          return;
        }
        const next = {
          [isVertical ? 'ArrowRight' : 'ArrowDown']: size + keyboardStep * growth,
          [isVertical ? 'ArrowLeft' : 'ArrowUp']: size - keyboardStep * growth,
          Home: min,
          End: max,
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        resize(next);
      }}
    />
  );
}
