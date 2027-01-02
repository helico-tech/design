import * as React from 'react';

/**
 * Values for CSS, such as `--ui-part`, so that a design can draw a bar, whole blocks or a mark with them. Props for one
 * element. A strict content policy blocks a `style` in the HTML of a server, and React does not notice, so this sets it again.
 */
export function useCssVariables<Part extends HTMLElement>(
  values: Readonly<Record<`--ui-${string}`, number | string | null>>,
): { ref: React.RefObject<Part | null>; style: React.CSSProperties } {
  const ref = React.useRef<Part>(null);
  const style = Object.fromEntries(Object.entries(values).filter(([, value]) => value !== null));
  React.useLayoutEffect(() => {
    for (const [name, value] of Object.entries(style)) ref.current?.style.setProperty(name, String(value));
  });
  return { ref, style };
}
