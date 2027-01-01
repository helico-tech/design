import * as React from 'react';
import { tabStops } from './focus';

type Wanted = HTMLElement | boolean | null | void;
/** As in Base UI: what people opened the layer with, and `''` when it was something else. */
type Opener = '' | 'keyboard' | 'mouse' | 'pen' | 'touch';

/**
 * A key goes on after `keydown`: to what has the focus then. A dialog that opens with a letter would have that letter in its
 * first field, and one that opens with Enter would press its own button.
 */
function isKeyGoingOn(): boolean {
  // oxlint-disable-next-line typescript/no-deprecated -- Base UI asks for the element in a microtask, without an event.
  const { event } = window;
  return event?.type === 'keydown' && !event.defaultPrevented;
}

/**
 * Props for the popup of a layer that people type in. Base UI gives it the focus in the next frame, and on a busy computer
 * that is more than 100 ms later. Until then the keys go to what had the focus, so someone who types quickly would write in
 * the page behind it. `wanted` gets the focus, and without it the first control, or after a touch the popup itself.
 */
export function useFirstFocus(wanted?: React.RefObject<HTMLElement | null> | boolean | ((opener: Opener) => Wanted)): {
  ref: React.RefObject<HTMLDivElement | null>;
  initialFocus: (opener: Opener) => Wanted;
} {
  const ref = React.useRef<HTMLDivElement>(null);
  return {
    ref,
    initialFocus: (opener) => {
      const popup = ref.current;
      let element: Wanted = opener === 'touch' ? popup : true;
      if (typeof wanted === 'function') element = wanted(opener);
      else if (typeof wanted === 'boolean') element = wanted;
      else if (wanted) element = wanted.current;
      if (!popup || element === undefined || element === false || isKeyGoingOn()) return element;
      const first =
        element instanceof HTMLElement
          ? element
          : ([...popup.querySelectorAll<HTMLElement>(tabStops)].find((stop) => stop.getClientRects().length > 0) ??
            popup);
      // The popup has no place yet, and the page would scroll to where it is not.
      first.focus({ preventScroll: true });
      if (document.activeElement !== first) return element;
      requestAnimationFrame(() => {
        if (first !== popup && document.activeElement === first)
          first.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      });
      // Nothing to do for Base UI. It would take the focus back from someone who is already further.
      return false;
    },
  };
}
