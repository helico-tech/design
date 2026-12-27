import * as React from 'react';

/**
 * Says at which ends of a row that scrolls there is more, as `data-overflow-start` and `-end`. A design shows it: many
 * computers draw a scrollbar only while people scroll. Outside React, because nothing else changes with it.
 */
export function markOverflow(part: Element): void {
  const { scrollWidth, clientWidth } = part;
  // Negative in right to left.
  const start = Math.abs(part.scrollLeft);
  // WebKit rounds the size of the content up, so one pixel says nothing.
  part.toggleAttribute('data-overflow-start', start > 1);
  part.toggleAttribute('data-overflow-end', scrollWidth - clientWidth - start > 1);
}

/** `markOverflow` for one part whose children do not change, only their size. */
export function useOverflowMarks(part: HTMLElement | null): void {
  React.useLayoutEffect(() => {
    if (!part) return;
    const update = (): void => markOverflow(part);
    update();
    part.addEventListener('scroll', update, { passive: true });
    const sizes = new ResizeObserver(update);
    for (const one of [part, ...part.children]) sizes.observe(one);
    return () => {
      part.removeEventListener('scroll', update);
      sizes.disconnect();
    };
  }, [part]);
}
