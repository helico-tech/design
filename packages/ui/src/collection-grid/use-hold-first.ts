import * as React from 'react';

/** The rows take their places in a few pictures, in milliseconds. Who zooms on in that time has still seen the same first one. */
const settling = 150;

/**
 * After a zoom, or in a window of another width, what people saw first is still there. Without it they are somewhere else in
 * 10,000 things. `shape` is what decides how many stand beside each other and how high they are.
 */
export function useHoldFirst({
  root,
  shape,
  firstInSight,
  show,
}: {
  root: HTMLElement | null;
  shape: string;
  firstInSight: () => string | undefined;
  show: (key: string) => void;
}): { onScroll: () => void } {
  const first = React.useRef<string | undefined>(undefined);
  const before = React.useRef(shape);
  const until = React.useRef(-Infinity);
  const note = (): void => {
    if (performance.now() > until.current) first.current = root && root.scrollTop > 0 ? firstInSight() : undefined;
  };
  const hold = React.useEffectEvent(() => {
    if (first.current !== undefined) show(first.current);
  });
  React.useLayoutEffect(() => {
    if (before.current === shape) return;
    before.current = shape;
    if (first.current === undefined) return;
    until.current = performance.now() + settling;
    hold();
  }, [shape]);
  // After a jump the rows come later than the scrolling.
  const noteNow = React.useEffectEvent(note);
  React.useEffect(() => noteNow());
  return { onScroll: note };
}
