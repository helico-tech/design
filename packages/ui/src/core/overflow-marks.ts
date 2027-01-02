import * as React from 'react';

type OverflowAxis = 'inline' | 'block';

/**
 * Says at which ends of a scrollable part there is more, as `data-overflow-start` and `-end`. A design shows it: many
 * computers draw a scrollbar only while people scroll. Outside React, because nothing else changes with it.
 */
export function markOverflow(part: Element, axis: OverflowAxis = 'inline'): void {
  // Inline scroll is negative in right to left.
  const start = axis === 'block' ? part.scrollTop : Math.abs(part.scrollLeft);
  const range = axis === 'block' ? part.scrollHeight - part.clientHeight : part.scrollWidth - part.clientWidth;
  // WebKit rounds the size of the content up, so one pixel says nothing.
  part.toggleAttribute('data-overflow-start', start > 1);
  part.toggleAttribute('data-overflow-end', range - start > 1);
}

/** `markOverflow` for one part whose children do not change, only their size. */
export function useOverflowMarks(part: HTMLElement | null, axis: OverflowAxis = 'inline'): void {
  React.useLayoutEffect(() => {
    if (!part) return;
    const update = (): void => markOverflow(part, axis);
    update();
    part.addEventListener('scroll', update, { passive: true });
    const sizes = new ResizeObserver(update);
    for (const one of [part, ...part.children]) sizes.observe(one);
    return () => {
      part.removeEventListener('scroll', update);
      sizes.disconnect();
    };
  }, [part, axis]);
}
