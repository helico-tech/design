import * as React from 'react';

/** "3 minutes ago" is never more wrong than this. */
const step = 30_000;

let current = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

const tick = (): void => {
  current = Date.now();
  for (const listener of listeners) listener();
};
/** A tab in the background gets few ticks, so look at the clock as soon as people come back. */
const onVisible = (): void => {
  if (document.visibilityState === 'visible') tick();
};

/** One clock for the whole page, however many times it shows. */
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) {
    timer = setInterval(tick, step);
    document.addEventListener('visibilitychange', onVisible);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisible);
  };
}
/** Nobody looks at the clock for a time that is fixed. */
const zero = (): number => 0;
const still = (): (() => void) => () => undefined;

function read(): number {
  // Nobody listened for a while, so nobody moved it on. Or the clock of the computer was put right.
  if (Math.abs(Date.now() - current) >= step) current = Date.now();
  return current;
}
/** Rounded, because React asks twice and wants the same answer. */
const readOnServer = (): number => Math.floor(Date.now() / step) * step;

/** The time in milliseconds, of now or `fixed`. It moves on by itself unless it is `fixed`. */
export function useNow(fixed?: number): number {
  const isMoving = fixed === undefined;
  const now = React.useSyncExternalStore(
    isMoving ? subscribe : still,
    isMoving ? read : zero,
    isMoving ? readOnServer : zero,
  );
  return fixed ?? now;
}
