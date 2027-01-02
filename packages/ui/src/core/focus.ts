import * as React from 'react';

/** What the keyboard stops at. Not what cannot have the focus now, such as a button that is disabled. */
export const tabStops =
  ':is(a[href], button, input:not([type="hidden"]), select, textarea, [tabindex="0"]):not(:disabled, [inert], [inert] *, [tabindex="-1"])';

const stopsIn = (element: Element): HTMLElement[] =>
  [...element.querySelectorAll<HTMLElement>(tabStops)].filter((stop) => stop.getClientRects().length > 0);

/**
 * Where the keyboard goes on after `part`: the next stop, or the page or dialog around it. Call this while the part is in
 * the page, and what it returns when the part is gone.
 */
function wayOnFrom(part: Element): () => { next: HTMLElement; place: HTMLElement } {
  const place = part.closest<HTMLElement>('main, [role="dialog"], [role="alertdialog"]') ?? document.body;
  const before = stopsIn(place).filter(
    (stop) => stop.compareDocumentPosition(part) & Node.DOCUMENT_POSITION_FOLLOWING && !stop.contains(part),
  );
  return () => {
    // What came in place of the part stands behind the last one before it.
    const stops = stopsIn(place);
    const last = before.findLast((stop) => stop.isConnected);
    return { next: stops[last ? stops.indexOf(last) + 1 : 0] ?? last ?? place, place };
  };
}

/** What had the focus went away, and nothing else got it. */
export const isFocusLost = (): boolean => (document.activeElement ?? document.body) === document.body;

/** When the whole app goes away with the part, the focus is for what else is on the page. Call it while the part is there. */
const appOf = (part: Element): (() => boolean) => {
  const app = part.closest('[data-design]');
  return () => app === null || app.isConnected;
};

/**
 * A button can take away the part of the page that it stands in: the cross of a message, "Try again". The focus would then
 * be nowhere, and people with a keyboard would start again at the top. It goes to the next stop, or to the page or dialog
 * around it. Not when they press but when React takes the part away: that can be much later, or never. Returns the ref for
 * the part, and `ref` of the app still gets it. `instead` is for a component that knows a better place.
 */
export function useFocusAfterRemoval<Part extends HTMLElement>(
  ref?: React.Ref<Part>,
  instead?: () => HTMLElement | null | undefined,
): React.RefObject<Part | null> {
  const partRef = React.useRef<Part>(null);
  const better = React.useEffectEvent(() => instead?.());
  React.useImperativeHandle(ref, () => partRef.current!, []);
  React.useLayoutEffect(() => {
    const part = partRef.current;
    if (!part) return;
    return () => {
      // It is still in the page here.
      const focused = document.activeElement;
      if (!focused || !part.contains(focused)) return;
      const wayOn = wayOnFrom(part);
      const isAppThere = appOf(part);
      const byKeyboard = focused.matches(':focus-visible');
      queueMicrotask(() => {
        // In development React also does this once at the start. And the app may know a better place.
        if (part.isConnected || !isAppThere() || !isFocusLost()) return;
        const { next, place } = wayOn();
        // A finger that closes a message does not ask for the keys on the screen.
        const opensKeys = !byKeyboard && next.matches('input, textarea');
        (better() ?? (opensKeys ? place : next)).focus();
      });
    };
  }, []);
  return partRef;
}

/** The opener of the last menu. What opens from an item of it has only that item to go back to, and that is gone by then. */
let menuOpener: Element | null = null;
const inMenu = '[role="menu"]';

interface WayBack {
  /** What the layer was opened from is gone, and the app is not. */
  isGone: () => boolean;
  /** Call it when the layer goes away. `isOver` is for one that had other layers in it: with those the focus went away too. */
  goOn: (isOver?: boolean) => void;
}

function wayBackTo(opener: Element): WayBack {
  const isAppThere = appOf(opener);
  const wayOn = wayOnFrom(opener);
  const isGone = (): boolean => !opener.isConnected && isAppThere();
  return {
    isGone,
    goOn: (isOver = false) => {
      // The first one is that of Base UI, which knows more places, and leaves the focus where the app has put it. A popup
      // that opens from the menu takes the focus in the next frame, and would close when it went elsewhere before that.
      queueMicrotask(() =>
        queueMicrotask(() =>
          requestAnimationFrame(() => {
            if (!isFocusLost()) return;
            if (isGone()) wayOn().next.focus();
            else if (isOver && opener instanceof HTMLElement && opener !== document.body) opener.focus();
          }),
        ),
      );
    },
  };
}

/**
 * In a menu, for as long as it is open. It gives the focus back to what it was opened from, but that can be gone: "Delete"
 * takes the row away. Then the keyboard goes on behind it. `from` is the button of the menu, and without one it is what has
 * the focus when the menu opens.
 */
export function useFocusAfterMenu(from: () => Element | null | undefined): void {
  const open = React.useEffectEvent(() => from() ?? document.activeElement ?? document.body);
  React.useLayoutEffect(() => {
    const opener = open();
    if (!opener.closest(inMenu)) menuOpener = opener;
    const way = wayBackTo(opener);
    return () => way.goOn();
  }, []);
}

/**
 * The same for a dialog: the file that people rename in it can be one that their search hides then. Base UI would go to what
 * had an earlier layer, or nowhere. `FocusKeeper` with `backRef` goes in the `popup`, which gets `finalFocus` when the app gives
 * none.
 */
export function useFocusAfterDialog(popup: React.RefObject<Element | null>): {
  backRef: React.RefObject<WayBack | null>;
  finalFocus: () => boolean;
} {
  const backRef = React.useRef<WayBack>(null);
  return {
    backRef,
    finalFocus: () => {
      const focused = document.activeElement ?? document.body;
      // Not when the app has put the focus elsewhere: Base UI does not look at that when it gets a function.
      return !backRef.current?.isGone() && (focused === document.body || popup.current?.contains(focused) === true);
    },
  };
}

export function FocusKeeper({ backRef }: { backRef: React.RefObject<WayBack | null> }): null {
  React.useLayoutEffect(() => {
    const focused = document.activeElement ?? document.body;
    const way = wayBackTo((focused.closest(inMenu) && menuOpener) || focused);
    backRef.current = way;
    return () => way.goOn(true);
  }, [backRef]);
  return null;
}
