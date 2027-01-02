/**
 * Which things are chosen, or open, out of a list that can be longer than what the browser has. `include` names those that
 * are, `exclude` those that are not. So "all 5,000" is one flag and no list of 5,000 names, and it is never the same as
 * "the 50 on this page", which has 50 names.
 *
 * `exclude` is about what the list is now. When people change the filter, it would silently mean other things: see
 * `forNewQuestion`.
 */
export interface IdSet {
  readonly mode: 'exclude' | 'include';
  readonly ids: ReadonlySet<string>;
}

const noIds: ReadonlySet<string> = new Set();
/** Nothing. Always the same object, so it is good as a default. */
export const nothing: IdSet = { mode: 'include', ids: noIds };
/** Everything, also what the browser does not have. */
export const everything: IdSet = { mode: 'exclude', ids: noIds };

export const only = (...ids: readonly string[]): IdSet => ({ mode: 'include', ids: new Set(ids) });

export const hasId = ({ mode, ids }: IdSet, id: string): boolean => ids.has(id) === (mode === 'include');

/** Puts things in, or takes them out. The same object when nothing changes. */
export function withIds(set: IdSet, changed: Iterable<string>, isIn: boolean): IdSet {
  const named = isIn === (set.mode === 'include');
  let ids: Set<string> | undefined;
  for (const id of changed) {
    if (set.ids.has(id) === named) continue;
    ids ??= new Set(set.ids);
    if (named) ids.add(id);
    else ids.delete(id);
  }
  return ids ? { mode: set.mode, ids } : set;
}

/** Whether both say the same, also when they are not the same object. */
export const isSameSet = (one: IdSet, other: IdSet): boolean =>
  one === other ||
  (one.mode === other.mode && one.ids.size === other.ids.size && [...one.ids].every((id) => other.ids.has(id)));

/** How many there are. `total` is the length of the whole list, also of what the browser does not have. */
export const countIds = ({ mode, ids }: IdSet, total: number): number =>
  mode === 'include' ? ids.size : Math.max(0, total - ids.size);

/** The place of the first one that is in the set, for a list that the keys come into. */
export function firstChosen(set: IdSet, count: number, keyAt: (index: number) => string): number | undefined {
  if (set.mode === 'include' && set.ids.size === 0) return undefined;
  for (let index = 0; index < count; index += 1) if (hasId(set, keyAt(index))) return index;
  return undefined;
}

/** For the box above a list: whether all, some or none of these are in the set. */
export function shareOf(set: IdSet, ids: readonly string[]): 'all' | 'none' | 'some' {
  const [first] = ids;
  if (first === undefined) return 'none';
  const isIn = hasId(set, first);
  // At the first other one it is known.
  for (const id of ids) if (hasId(set, id) !== isIn) return 'some';
  return isIn ? 'all' : 'none';
}

/**
 * The choice after people ask for other things, with a search or a filter. What they chose one by one stays, also when it is
 * out of view. "All" ends, because it would now mean things that nobody chose.
 */
export const forNewQuestion = (set: IdSet): IdSet => (set.mode === 'exclude' ? nothing : set);
