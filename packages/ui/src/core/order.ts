/*
 * Moves things in a list or a tree. Dragging, the keys and the menu "Move" all end here, so that they cannot differ. Without
 * React and without a page.
 */

/** Where something lands: beside another one, or in it. */
export interface DropPlace {
  key: string;
  side: 'after' | 'before' | 'inside';
}

/** What people can do without dragging. `in` goes into the one before it. */
export type MoveStep = 'down' | 'first' | 'in' | 'last' | 'out' | 'up';

/** Puts one beside another. The same list when it stands there already. */
export function moveBeside(keys: readonly string[], key: string, place: DropPlace): readonly string[] {
  if (key === place.key || !keys.includes(key) || !keys.includes(place.key)) return keys;
  const rest = keys.filter((one) => one !== key);
  rest.splice(rest.indexOf(place.key) + (place.side === 'after' ? 1 : 0), 0, key);
  return rest.every((one, index) => one === keys[index]) ? keys : rest;
}

/** Where a step brings it. `undefined` when it cannot go there. */
export function placeAfterStep(keys: readonly string[], key: string, step: MoveStep): DropPlace | undefined {
  const index = keys.indexOf(key);
  const [target, side] = {
    up: [keys[index - 1], 'before'] as const,
    down: [keys[index + 1], 'after'] as const,
    first: [keys[0], 'before'] as const,
    last: [keys.at(-1), 'after'] as const,
    in: [undefined, 'inside'] as const,
    out: [undefined, 'after'] as const,
  }[step];
  return index === -1 || target === undefined || target === key ? undefined : { key: target, side };
}

/**
 * On which side of a line the pointer is. `at` goes from 0 at its start to 1 at its end. Something that others can go into
 * has a middle, which is the largest part, because that is what people aim at.
 */
export function sideAt(at: number, canGoInside: boolean): DropPlace['side'] {
  const edge = canGoInside ? 0.25 : 0.5;
  if (at < edge) return 'before';
  return at >= 1 - edge ? 'after' : 'inside';
}

/** One line of a tree, as much as a move needs. */
export interface TreePlace {
  key: string;
  parent: string | undefined;
}

/** Whether `key` is `other` or stands somewhere in it. Something cannot move into itself. */
export function isWithin(places: readonly TreePlace[], key: string, other: string): boolean {
  const parents = new Map(places.map((place) => [place.key, place.parent]));
  for (let one: string | undefined = key; one !== undefined; one = parents.get(one)) if (one === other) return true;
  return false;
}

/** Where something is in a tree: its parent, and its place among the others there without itself, from 0. */
export interface TreeTarget {
  parent: string | undefined;
  index: number;
}

/** `undefined` when it cannot go there, or is there already. `children` are the lines that show, also of closed ones none. */
export function treeTarget(places: readonly TreePlace[], key: string, drop: DropPlace): TreeTarget | undefined {
  const own = places.find((one) => one.key === key);
  const other = places.find((one) => one.key === drop.key);
  if (!own || !other || isWithin(places, drop.key, key)) return undefined;
  const parent = drop.side === 'inside' ? other.key : other.parent;
  const siblings = places.filter((one) => one.parent === parent && one.key !== key).map((one) => one.key);
  const index = drop.side === 'inside' ? siblings.length : siblings.indexOf(drop.key) + (drop.side === 'after' ? 1 : 0);
  const before = places.filter((one) => one.parent === own.parent).findIndex((one) => one.key === key);
  return parent === own.parent && index === before ? undefined : { parent, index };
}

/** The same for the menu and the keys. */
export function treeTargetAfterStep(
  places: readonly TreePlace[],
  key: string,
  step: MoveStep,
  canGoInside: (key: string) => boolean,
): TreeTarget | undefined {
  const own = places.find((one) => one.key === key);
  if (!own) return undefined;
  const siblings = places.filter((one) => one.parent === own.parent).map((one) => one.key);
  let drop = placeAfterStep(siblings, key, step);
  if (step === 'out' && own.parent !== undefined) drop = { key: own.parent, side: 'after' };
  const before = siblings[siblings.indexOf(key) - 1];
  if (step === 'in' && before !== undefined && canGoInside(before)) drop = { key: before, side: 'inside' };
  return drop && treeTarget(places, key, drop);
}
