import * as React from 'react';

const never = (): (() => void) => () => undefined;

/** `false` while React takes over the HTML of a server, and `true` right after that and in every other case. */
export function useHydrated(): boolean {
  return React.useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
}
