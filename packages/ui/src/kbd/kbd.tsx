'use client';

import type * as React from 'react';
import { KeyCaps, useShownKeys } from '../core/key-caps';
import type { kbdSpec } from './kbd.spec';

export interface KbdProps extends Omit<React.ComponentProps<'kbd'>, 'children'> {
  /**
   * With a plus between them: `Mod+Shift+P`, `Escape`, `?`. `Mod` is the Command key on a Mac and Ctrl elsewhere, `Alt` is
   * the Option key there. Keys: `Enter`, `Escape`, `Tab`, `Space`, `Backspace`, `Delete`, `Up`, `Down`, `Left`, `Right`.
   */
  keys: string;
  size?: (typeof kbdSpec.axes.size)[number];
}

/** Keys to press, as they are on the keyboard of who looks. Only shows them: the app listens. */
export function Kbd({ keys: text, size = 'md', ...props }: KbdProps): React.ReactElement {
  const { keys, joint, spoken, known } = useShownKeys(text);
  return (
    <kbd {...props} data-slot="kbd" data-size={size} data-waiting={known ? undefined : ''}>
      <span aria-hidden="true">
        <KeyCaps keys={keys} joint={joint} slot="kbd-key" />
      </span>
      <span data-visually-hidden="">{spoken}</span>
    </kbd>
  );
}
