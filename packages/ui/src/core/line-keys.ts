import { foldText } from './match';

/*
 * Where the keys go in a list of lines, and what a press does to the choice. Without React and without a page, because
 * `DataTable`, `List` and `Tree` must do the same.
 */

/** The line that a key goes to. `undefined` when the key is not about lines. It stays at the first and the last one. */
export function lineAfterKey(key: string, index: number, count: number, page: number): number | undefined {
  const next = {
    ArrowDown: index + 1,
    ArrowUp: index - 1,
    PageDown: index + page,
    PageUp: index - page,
    Home: 0,
    End: count - 1,
  }[key];
  return next === undefined || count === 0 ? undefined : Math.min(count - 1, Math.max(0, next));
}

/**
 * The next line whose text starts with what people typed, around the end to the start. The same letter again goes to the
 * next line with it. `-1` when there is none.
 */
export function lineWithText(
  typed: string,
  index: number,
  count: number,
  textAt: (index: number) => string | undefined,
): number {
  const { folded } = foldText(typed);
  const letter = folded.charAt(0);
  const isOneLetter = folded === letter.repeat(folded.length);
  const wanted = isOneLetter ? letter : folded;
  if (!wanted) return -1;
  // More letters of the same word may still be about the line where the first one went.
  const start = isOneLetter ? index + 1 : index;
  for (let step = 0; step < count; step += 1) {
    const place = (start + step + count) % count;
    // Of a long text only the start. A letter can become two, and never less than one with its signs behind it.
    if (foldText((textAt(place) ?? '').slice(0, wanted.length * 4)).folded.startsWith(wanted)) return place;
  }
  return -1;
}

/** The keys from one line to another, both included, in whatever order. */
export function keysBetween(keys: readonly string[], first: string, second: string): readonly string[] {
  const [a, b] = [keys.indexOf(first), keys.indexOf(second)];
  if (b === -1) return [];
  return a === -1 ? [second] : keys.slice(Math.min(a, b), Math.max(a, b) + 1);
}
