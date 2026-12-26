import * as React from 'react';

/** How much of a range a value takes, from 0 to 1. Something that is no number, and a range without a length, give 0. */
export function partOf(value: number, min: number, max: number): number {
  const part = (value - min) / (max - min);
  return Number.isFinite(part) ? Math.min(1, Math.max(0, part)) : 0;
}

/**
 * Props for the line of a meter or of progress. `--ui-part` goes to CSS as a number, and not as a width, so that a design
 * can draw a bar, whole blocks or a ring with it.
 *
 * A strict content policy blocks a `style` in the HTML of a server, and React does not notice. So this sets it again.
 */
export function usePart(part: number | null): {
  ref: React.RefObject<HTMLDivElement | null>;
  style: React.CSSProperties | undefined;
} {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    if (part !== null) ref.current?.style.setProperty('--ui-part', String(part));
  }, [part]);
  return { ref, style: part === null ? undefined : ({ '--ui-part': part } as React.CSSProperties) };
}
