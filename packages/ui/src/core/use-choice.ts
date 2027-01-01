import * as React from 'react';
import { everything, hasId, type IdSet, isSameSet, nothing, only, shareOf, withIds } from './id-set';
import { keysBetween } from './line-keys';

/** `replace`: a press. `toggle`: with Ctrl or Command, a box or the space bar. `range`: with Shift. */
export type ChoiceGesture = 'range' | 'replace' | 'toggle';

export interface Choice {
  /** `from` is where a range starts when nothing says so yet: the line that had the focus. */
  choose: (key: string, gesture: ChoiceGesture, from?: string) => void;
  /** The next range starts here. For a list where the keys move without a choice. With `keep` only when nothing says so yet. */
  startAt: (key: string, keep?: boolean) => void;
  /** Everything that people can see here, or nothing when that is chosen already. For the box above the lines. */
  chooseShown: () => void;
  /** Also what the browser does not have. */
  chooseEverything: () => void;
  clear: () => void;
  /** Of what people can see here. */
  share: 'all' | 'none' | 'some';
}

/** "All" is not about a line that nobody can choose. One that the app names is chosen, also when it is off. */
export const isInChoice = (value: IdSet, key: string, disabled: boolean): boolean =>
  hasId(value, key) && !(disabled && value.mode === 'exclude');

/**
 * What presses and keys do to a choice of many. Shift goes from the last line that was chosen without it, and a smaller
 * range gives back what the larger one took. `keys` are those that can be chosen, from first to last.
 */
export function useChoice(
  value: IdSet,
  onChange: (value: IdSet) => void,
  keys: readonly string[],
  mode: 'multiple' | 'single' = 'multiple',
): Choice {
  // `base` is what was chosen without the range that grows and shrinks now. `known` is the choice after the last gesture: when
  // the app has another one since, it cleared it or chose itself, and then nothing of `base` may come back.
  const anchor = React.useRef<{ key: string; base: IdSet; known: IdSet } | null>(null);
  const change = (next: IdSet): void => {
    if (next !== value) onChange(next);
  };
  const share = shareOf(value, keys);
  return {
    choose: (key, gesture, from) => {
      if (from !== undefined) anchor.current ??= { key: from, base: value, known: value };
      if (gesture === 'range' && mode === 'multiple' && anchor.current) {
        // The range goes on behind a line that nobody can choose.
        if (!keys.includes(key)) return;
        const { known } = anchor.current;
        const base = isSameSet(value, known) ? anchor.current.base : value;
        // It cannot start at the name of a group, at a line that nobody can choose or at one that is gone: then it does here.
        const start = keys.includes(anchor.current.key) ? anchor.current.key : key;
        const next = withIds(base, keysBetween(keys, start, key), true);
        anchor.current = { key: start, base, known: next };
        change(next);
        return;
      }
      const isIn = hasId(value, key);
      const next =
        gesture === 'toggle' || gesture === 'range'
          ? mode === 'single'
            ? isIn
              ? nothing
              : only(key)
            : withIds(value, [key], !isIn)
          : only(key);
      anchor.current = { key, base: next, known: next };
      change(next);
    },
    startAt: (key, keep = false) => {
      if (!keep || !anchor.current) anchor.current = { key, base: value, known: value };
    },
    chooseShown: () => {
      anchor.current = null;
      if (share === 'all') change(value.mode === 'exclude' ? nothing : withIds(value, keys, false));
      else change(withIds(value, keys, true));
    },
    chooseEverything: () => {
      anchor.current = null;
      change(everything);
    },
    clear: () => {
      anchor.current = null;
      change(nothing);
    },
    share,
  };
}
