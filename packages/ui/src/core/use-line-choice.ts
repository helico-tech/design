import type * as React from 'react';
import type { IdSet } from './id-set';
import { type Choice, useChoice } from './use-choice';

export interface LineChoiceOptions {
  value: IdSet;
  onChange: (value: IdSet) => void;
  /** Those that can be chosen, from first to last. */
  keys: readonly string[];
  mode: 'multiple' | 'none' | 'single';
  /** Each line has a box. The keys then go over the lines without a choice, and a press opens a line. */
  hasBoxes: boolean;
  keyAt: (index: number) => string;
  /** Not for the name of a group or a line that is off. */
  canChooseAt: (index: number) => boolean;
}

export interface LineChoice {
  choice: Choice;
  /** Everything, nothing and, for a line that is no group, the space bar. `true` when it did something. */
  onKey: (event: React.KeyboardEvent, index: number, isGroup?: boolean) => boolean;
  /** `from` is where the keys were. */
  onMove: (index: number, extend: boolean, from: number) => void;
  /** `true` when the press also opens the line. */
  onPress: (event: React.MouseEvent, index: number, from: number) => boolean;
}

/** What keys and presses on lines do to the choice, for `List` and `CollectionGrid`: people learn it once. */
export function useLineChoice({
  value,
  onChange,
  keys,
  mode,
  hasBoxes,
  keyAt,
  canChooseAt,
}: LineChoiceOptions): LineChoice {
  const choice = useChoice(value, onChange, keys, mode === 'single' ? 'single' : 'multiple');
  return {
    choice,
    onKey: (event, index, isGroup = false) => {
      const { key } = event;
      const isJump = event.ctrlKey || event.metaKey;
      if (mode === 'multiple' && isJump && key.toLowerCase() === 'a') {
        if (choice.share !== 'all') choice.chooseShown();
        return true;
      }
      // In a `QuickLook` the space bar alone opens the preview, and this still chooses.
      if (isJump && key !== ' ') return false;
      if (hasBoxes && key === 'Escape' && (value.ids.size > 0 || value.mode === 'exclude')) {
        event.stopPropagation();
        choice.clear();
        return true;
      }
      if (key !== ' ' || mode === 'none' || isGroup) return false;
      if (canChooseAt(index)) choice.choose(keyAt(index), event.shiftKey ? 'range' : 'toggle');
      return true;
    },
    onMove: (index, extend, from) => {
      if (mode === 'none') return;
      if (!canChooseAt(index)) {
        // The range goes over it.
        if (extend) choice.startAt(keyAt(from), true);
      } else if (extend) choice.choose(keyAt(index), 'range', keyAt(from));
      else if (hasBoxes) choice.startAt(keyAt(index));
      else choice.choose(keyAt(index), 'replace');
    },
    onPress: (event, index, from) => {
      if (!canChooseAt(index)) return false;
      const extend = event.shiftKey;
      const isPlain = !extend && !event.ctrlKey && !event.metaKey;
      if (mode !== 'none' && !(hasBoxes && isPlain))
        choice.choose(keyAt(index), extend ? 'range' : isPlain ? 'replace' : 'toggle', keyAt(from));
      return isPlain;
    },
  };
}
