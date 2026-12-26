'use client';

import * as React from 'react';
import { useDesign } from '../design/provider';

export interface PaneResizerProps {
  label: string;
  /** The side of the content on which the pane stands. */
  side: 'end' | 'start';
  /** Current width in pixels. */
  width: number;
  range: readonly [min: number, max: number];
  /** `null` goes back to the width of the design. */
  onResize: (width: number | null) => void;
  onDraggingChange: (dragging: boolean) => void;
}

const keyboardStep = 16;

/** The edge between a pane and the content. Drag it, use the arrow keys, or double-click to go back to the default. */
export function PaneResizer({
  label,
  side,
  width,
  range: [min, max],
  onResize,
  onDraggingChange,
}: PaneResizerProps): React.ReactElement {
  const { direction } = useDesign();
  const [drag, setDrag] = React.useState<{ x: number; width: number } | null>(null);
  // +1 when moving right makes the pane wider.
  const growth = (side === 'start' ? 1 : -1) * (direction === 'rtl' ? -1 : 1);

  const resize = (next: number): void => onResize(Math.round(Math.min(max, Math.max(min, next))));
  const endDrag = (): void => {
    setDrag(null);
    onDraggingChange(false);
  };

  return (
    <div
      // A separator that can be focused and moved is a widget (ARIA window splitter). `<hr>` cannot be one.
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="separator"
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={width}
      data-slot="app-shell-resizer"
      data-side={side}
      data-dragging={drag ? '' : undefined}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setDrag({ x: event.clientX, width });
        onDraggingChange(true);
      }}
      onPointerMove={(event) => {
        if (drag) resize(drag.width + (event.clientX - drag.x) * growth);
      }}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDoubleClick={() => onResize(null)}
      onKeyDown={(event) => {
        const next = {
          ArrowRight: width + keyboardStep * growth,
          ArrowLeft: width - keyboardStep * growth,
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
