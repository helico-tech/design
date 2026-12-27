import * as React from 'react';

/** What the keyboard stops at. Not what cannot have the focus now, such as a button that is disabled. */
export const tabStops =
  ':is(a[href], button, input:not([type="hidden"]), select, textarea, [tabindex="0"]):not(:disabled, [inert], [inert] *, [tabindex="-1"])';

const stopsIn = (element: Element): HTMLElement[] =>
  [...element.querySelectorAll<HTMLElement>(tabStops)].filter((stop) => stop.getClientRects().length > 0);

/**
 * A button can take away the part of the page that it stands in: the cross of a message, "Try again". The focus would then
 * be nowhere, and people with a keyboard would start again at the top. It goes to the next stop, or to the page or dialog
 * around it. Not when they press but when React takes the part away: that can be much later, or never. Returns the ref for
 * the part, and `ref` of the app still gets it.
 */
export function useFocusAfterRemoval<Part extends HTMLElement>(
  ref: React.Ref<Part> | undefined,
): React.RefObject<Part | null> {
  const partRef = React.useRef<Part>(null);
  React.useImperativeHandle(ref, () => partRef.current!, []);
  React.useLayoutEffect(() => {
    const part = partRef.current;
    if (!part) return;
    return () => {
      // It is still in the page here.
      const focused = document.activeElement;
      if (!focused || !part.contains(focused)) return;
      const place = part.closest<HTMLElement>('main, [role="dialog"], [role="alertdialog"]') ?? document.body;
      const before = stopsIn(place).filter(
        (stop) => stop.compareDocumentPosition(part) & Node.DOCUMENT_POSITION_FOLLOWING && !stop.contains(part),
      );
      const byKeyboard = focused.matches(':focus-visible');
      queueMicrotask(() => {
        // In development React also does this once at the start. And the app may know a better place.
        if (part.isConnected || (document.activeElement ?? document.body) !== document.body) return;
        // What came in place of the part stands behind the last one before it.
        const stops = stopsIn(place);
        const last = before.findLast((stop) => stop.isConnected);
        const next = stops[last ? stops.indexOf(last) + 1 : 0] ?? last ?? place;
        // A finger that closes a message does not ask for the keys on the screen.
        const opensKeys = !byKeyboard && next.matches('input, textarea');
        (opensKeys ? place : next).focus();
      });
    };
  }, []);
  return partRef;
}
