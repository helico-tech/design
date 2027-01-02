import type * as React from 'react';
import type { UiStrings } from '../design/strings';

/*
 * Keys are written one way in the whole library: `Mod+Shift+P`. `Mod` is the Command key on a Mac or iPad and Ctrl
 * elsewhere. Text that an app has already made for one system, such as `⌘⇧P` or `Ctrl+K`, stays as it is.
 */

/**
 * People write a sign with several keys, and this is one of them. Safari sends the last one after the sign is there, and only
 * the old number tells.
 */
export const isForInputMethod = ({ nativeEvent }: React.KeyboardEvent): boolean =>
  nativeEvent.isComposing || nativeEvent.keyCode === 229;

export type Platform = 'apple' | 'other';

interface KeyName {
  /** What stands on the key of a Mac. */
  apple: string;
  /** The word on other keyboards, and what a screen reader says there. */
  other: keyof UiStrings;
  /** What a screen reader says on a Mac, when it has another name there. */
  spoken?: keyof UiStrings;
}

const named: Readonly<Record<string, KeyName>> = {
  mod: { apple: '⌘', other: 'keyControl', spoken: 'keyCommand' },
  ctrl: { apple: '⌃', other: 'keyControl' },
  alt: { apple: '⌥', other: 'keyAlt', spoken: 'keyOption' },
  shift: { apple: '⇧', other: 'keyShift' },
  enter: { apple: '↩', other: 'keyEnter' },
  escape: { apple: 'esc', other: 'keyEscape' },
  backspace: { apple: '⌫', other: 'keyBackspace' },
  delete: { apple: '⌦', other: 'keyDelete' },
  tab: { apple: '⇥', other: 'keyTab' },
  space: { apple: '␣', other: 'keySpace' },
  up: { apple: '↑', other: 'keyUp' },
  down: { apple: '↓', other: 'keyDown' },
  left: { apple: '←', other: 'keyLeft' },
  right: { apple: '→', other: 'keyRight' },
};
/** The order on the menus of a Mac. Elsewhere Ctrl is first. */
const order: Readonly<Record<Platform, readonly string[]>> = {
  apple: ['ctrl', 'alt', 'shift', 'mod'],
  other: ['mod', 'ctrl', 'alt', 'shift'],
};

/** `⌘⇧P` is three keys and `Ctrl+K` two. The last plus of `Ctrl++` is a key. */
function split(keys: string): string[] {
  const parts = keys.match(/[⌘⌥⇧⌃]|[^⌘⌥⇧⌃+]+|\+/gu) ?? [];
  return parts.filter((part, index) => part !== '+' || index === 0 || index === parts.length - 1);
}

export interface ShownKeys {
  /** One for each key cap. */
  keys: readonly string[];
  /** What stands between them: nothing on a Mac. */
  joint: '' | '+';
  /** For people who hear the page. A screen reader does not know the sign of a key. */
  spoken: string;
}

const nameOf = (part: string): KeyName | undefined => named[part.toLowerCase()];
const upper = (key: string): string => (key.length === 1 ? key.toLocaleUpperCase('en') : key);

export function showKeys(keys: string, platform: Platform, strings: UiStrings): ShownKeys {
  const parts = split(keys);
  // An app that writes the signs or `Ctrl` itself has decided for which system it is.
  const hasSigns = /[⌘⌥⇧⌃]/u.test(keys);
  if (hasSigns || parts.some((part) => part.toLowerCase() === 'ctrl'))
    return { keys: parts, joint: hasSigns ? '' : '+', spoken: parts.join(' ') };
  const place = (part: string): number => {
    const index = order[platform].indexOf(part.toLowerCase());
    return index === -1 ? order[platform].length : index;
  };
  const sorted = parts.toSorted((a, b) => place(a) - place(b));
  return {
    keys: sorted.map((part) => {
      const key = nameOf(part);
      return key ? (platform === 'apple' ? key.apple : strings[key.other]) : upper(part);
    }),
    joint: platform === 'apple' ? '' : '+',
    spoken: sorted
      .map((part) => {
        const key = nameOf(part);
        return key ? strings[platform === 'apple' ? (key.spoken ?? key.other) : key.other] : upper(part);
      })
      .join(' '),
  };
}

export const browserPlatform = (): Platform =>
  /Mac|iP(?:hone|ad|od)/.test(navigator.platform || navigator.userAgent) ? 'apple' : 'other';

const eventKeys: Readonly<Record<string, string>> = {
  escape: 'escape',
  ' ': 'space',
  arrowup: 'up',
  arrowdown: 'down',
  arrowleft: 'left',
  arrowright: 'right',
};

/** Whether an event is `Mod+K`. For keys that a component listens to itself. */
export function matchesKeys(event: KeyboardEvent, keys: string, platform: Platform): boolean {
  const wanted = new Set(split(keys).map((part) => part.toLowerCase()));
  const has = (key: string): boolean => wanted.delete(key);
  const mod = has('mod');
  const ctrl = has('ctrl') || (mod && platform === 'other');
  const meta = mod && platform === 'apple';
  const alt = has('alt');
  const shift = has('shift');
  const [key] = wanted;
  const pressed = event.key.toLowerCase();
  return (
    event.ctrlKey === ctrl &&
    event.metaKey === meta &&
    event.altKey === alt &&
    // `?` needs Shift on one keyboard and not on the next.
    (event.shiftKey === shift || (!shift && !/^[a-z]?$|^\w{2,}$/.test(key ?? ''))) &&
    key === (eventKeys[pressed] ?? pressed)
  );
}
