import * as React from 'react';

/**
 * Puts the place of the checked segment on the control around `thumb` as `--ui-thumb-start` and `--ui-thumb-size`, so that a design can
 * let one thumb slide. Directly on the element: React would draw the whole control again for each pixel. `order` says
 * which segments there are, because another one can take the place of the checked one.
 */
export function useThumb(thumb: HTMLElement | null, value: string | null, order: string): void {
  React.useLayoutEffect(() => {
    const control = thumb?.parentElement;
    if (!control) return;
    const { style } = control;

    /** Where the thumb must be: its start and its size. */
    const measure = (): [start: string, size: string] | null => {
      const segment = control.querySelector<HTMLElement>('[role="radio"][data-checked]');
      if (!segment) return null;
      const around = control.getBoundingClientRect();
      const box = segment.getBoundingClientRect();
      // Not `offsetWidth`, which is a whole number. What a scaled page or dialog adds to a box has to go again.
      const { direction, width } = getComputedStyle(control);
      const scale = around.width / Number.parseFloat(width) || 1;
      const edge = direction === 'rtl' ? around.right - box.right : box.left - around.left;
      return [`${edge / scale - control.clientLeft}px`, `${box.width / scale}px`];
    };
    let last: string | null | undefined = null;
    /** The thumb slides to another choice. When it appears or its segment gets another size, it is there at once. */
    const place = (slides: boolean): void => {
      const found = measure();
      if (found?.join() === last) return;
      last = found?.join();
      if (!found) {
        style.removeProperty('--ui-thumb-size');
        return;
      }
      if (!slides) thumb.style.setProperty('transition', 'none');
      style.setProperty('--ui-thumb-start', found[0]);
      style.setProperty('--ui-thumb-size', found[1]);
      if (slides) return;
      // Reading it makes the browser take the new place before the transition comes back.
      thumb.getBoundingClientRect();
      thumb.style.removeProperty('transition');
    };

    place(style.getPropertyValue('--ui-thumb-size') !== '');
    // It always reports once at the start. Only when the size is another one by then, the thumb must not slide on.
    const observer = new ResizeObserver(() => place(false));
    observer.observe(control);
    for (const segment of control.querySelectorAll('[role="radio"]')) observer.observe(segment);
    return () => observer.disconnect();
  }, [thumb, value, order]);
}
