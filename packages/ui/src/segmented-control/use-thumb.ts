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

    const place = (): void => {
      const segment = control.querySelector<HTMLElement>('[role="radio"][data-checked]');
      if (!segment) {
        style.removeProperty('--ui-thumb-size');
        return;
      }
      const around = control.getBoundingClientRect();
      const box = segment.getBoundingClientRect();
      // Not `offsetWidth`, which is a whole number. What a scaled page or dialog adds to a box has to go again.
      const { direction, width } = getComputedStyle(control);
      const scale = around.width / Number.parseFloat(width) || 1;
      const edge = direction === 'rtl' ? around.right - box.right : box.left - around.left;
      style.setProperty('--ui-thumb-start', `${edge / scale - control.clientLeft}px`);
      style.setProperty('--ui-thumb-size', `${box.width / scale}px`);
    };
    /** The thumb slides to another choice. When it appears or its segment gets another size, it is there at once. */
    const jump = (): void => {
      thumb.style.setProperty('transition', 'none');
      place();
      // Reading it makes the browser take the new place before the transition comes back.
      thumb.getBoundingClientRect();
      thumb.style.removeProperty('transition');
    };

    if (style.getPropertyValue('--ui-thumb-size')) place();
    else jump();
    let isFirst = true;
    const observer = new ResizeObserver(() => {
      // It always reports once at the start, and a jump would then end the slide. A font can have come just before it.
      if (isFirst) place();
      else jump();
      isFirst = false;
    });
    observer.observe(control);
    for (const segment of control.querySelectorAll('[role="radio"]')) observer.observe(segment);
    return () => observer.disconnect();
  }, [thumb, value, order]);
}
