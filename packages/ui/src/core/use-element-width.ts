import * as React from 'react';

/** Width of the content box, measured before the first paint. `null` until the element is mounted. */
export function useElementWidth(element: HTMLElement | null): number | null {
  const [width, setWidth] = React.useState<number | null>(null);
  React.useLayoutEffect(() => {
    if (!element) return;
    // The observer reports after the first paint, which would show the wide layout for one frame on a phone.
    // oxlint-disable-next-line react/set-state-in-effect
    setWidth(element.clientWidth);
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return width;
}
