import * as React from 'react';

/** A value outside React, for what changes with every move of the pointer. Only who listens draws again. */
export interface Store<Value extends object> {
  get: () => Value;
  set: (change: Partial<Value>) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createStore<Value extends object>(start: Value): Store<Value> {
  let value = start;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(change) {
      const isSame = Object.entries(change).every(([key, next]) => Object.is(value[key as keyof Value], next));
      if (isSame) return;
      value = { ...value, ...change };
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Draws again only when the picked part changes. It must be a plain value, or the same object as before. */
export const usePicked = <Value extends object, Part>(store: Store<Value>, pick: (value: Value) => Part): Part =>
  React.useSyncExternalStore(
    store.subscribe,
    () => pick(store.get()),
    () => pick(store.get()),
  );
