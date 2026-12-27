import * as React from 'react';
import { everything, hasId, type IdSet, nothing, only, shareOf, withIds } from './id-set';
import { keysBetween } from './line-keys';

/** `replace`: a press. `toggle`: with Ctrl or Command, a box or the space bar. `range`: with Shift. */
export type ChoiceGesture = 'range' | 'replace' | 'toggle';

export interface Choice {
  choose: (key: string, gesture: ChoiceGesture) => void;
  /** The next range starts here. For a list where the keys move without a choice. */
  startAt: (key: string) => void;
  /** Everything that people can see here, or nothing when that is chosen already. For the box above the lines. */
  chooseShown: () => void;
  /** Also what the browser does not have. */
  chooseEverything: () => void;
  clear: () => void;
  /** Of what people can see here. */
  share: 'all' | 'none' | 'some';
}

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
  // `base` is what was chosen without the range that grows and shrinks now.
  const anchor = React.useRef<{ key: string; base: IdSet } | null>(null);
  const change = (next: IdSet): void => {
    if (next !== value) onChange(next);
  };
  const share = shareOf(value, keys);
  return {
    choose: (key, gesture) => {
      if (gesture === 'range' && mode === 'multiple' && anchor.current) {
        change(withIds(anchor.current.base, keysBetween(keys, anchor.current.key, key), true));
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
      anchor.current = { key, base: next };
      change(next);
    },
    startAt: (key) => {
      anchor.current = { key, base: value };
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
