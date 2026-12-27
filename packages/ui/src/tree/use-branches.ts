import * as React from 'react';

interface BranchesOptions<Item> {
  getKey: (item: Item) => string;
  getChildren: (item: Item) => readonly Item[] | null | undefined;
  loadChildren: ((item: Item, signal: AbortSignal) => Promise<readonly Item[]>) | undefined;
}

export interface Branches<Item> {
  /** What the app knows, and else what came. */
  childrenOf: (item: Item) => readonly Item[] | null | undefined;
  /** Asks for the children of a branch, unless they are known, on their way, or did not come. */
  ask: (item: Item) => void;
  retry: (item: Item) => void;
  stateOf: (key: string) => 'failed' | 'loading' | undefined;
}

type Branch<Item> = 'failed' | 'loading' | readonly Item[];

/** The children of branches that the browser does not have at first. */
export function useBranches<Item>({ getKey, getChildren, loadChildren }: BranchesOptions<Item>): Branches<Item> {
  const [branches, setBranches] = React.useState<ReadonlyMap<string, Branch<Item>>>(new Map());
  /** The questions that wait for an answer. Not in the state, or one question goes out twice. */
  const asked = React.useRef(new Map<string, AbortController>());
  const load = React.useRef(loadChildren);
  React.useLayoutEffect(() => {
    load.current = loadChildren;
  });
  React.useEffect(() => {
    const waiting = asked.current;
    return () => {
      for (const one of waiting.values()) one.abort();
      waiting.clear();
    };
  }, []);

  const childrenOf = React.useCallback(
    (item: Item) => {
      const known = getChildren(item);
      const branch = known === undefined ? branches.get(getKey(item)) : undefined;
      return known ?? (typeof branch === 'object' ? branch : known);
    },
    [getChildren, getKey, branches],
  );
  const start = React.useCallback(
    (item: Item) => {
      const key = getKey(item);
      if (!load.current || asked.current.has(key)) return;
      const question = new AbortController();
      asked.current.set(key, question);
      const answer = (branch: Branch<Item>): void => {
        // The tree is gone.
        if (question.signal.aborted) return;
        asked.current.delete(key);
        setBranches((before) => new Map(before).set(key, branch));
      };
      setBranches((before) => new Map(before).set(key, 'loading'));
      load.current(item, question.signal).then(answer, () => answer('failed'));
    },
    [getKey],
  );
  const ask = React.useCallback(
    (item: Item) => {
      if (getChildren(item) === undefined && !branches.has(getKey(item))) start(item);
    },
    [getChildren, getKey, branches, start],
  );
  return {
    childrenOf,
    ask,
    retry: start,
    stateOf: (key) => {
      const branch = branches.get(key);
      return typeof branch === 'string' ? branch : undefined;
    },
  };
}
