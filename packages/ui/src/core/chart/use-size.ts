import * as React from 'react';

export interface ElementSize {
  width: number;
  height: number;
}

/** As `useElementWidth`, with the height. `null` on a server and until it is measured, and while it has no room. */
export function useElementSize(element: HTMLElement | null): ElementSize | null {
  const [size, setSize] = React.useState<ElementSize | null>(null);
  React.useLayoutEffect(() => {
    if (!element) return;
    const update = (): void => {
      const { clientWidth: width, clientHeight: height } = element;
      setSize((before) => {
        if (width === 0 || height === 0) return null;
        return before?.width === width && before.height === height ? before : { width, height };
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return element ? size : null;
}
