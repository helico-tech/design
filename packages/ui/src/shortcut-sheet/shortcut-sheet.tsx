'use client';

import * as React from 'react';
import { KeyCaps, usePlatform, useShownKeys } from '../core/key-caps';
import { matchesKeys, showKeys } from '../core/keys';
import { foldText, wordsOf } from '../core/match';
import { useControlled } from '../core/use-controlled';
import { useDesign } from '../design/provider';
import { Dialog, type DialogProps } from '../dialog/dialog';
import { TextField } from '../text-field/text-field';

export interface Shortcut {
  /** A unique shortcut in this group. */
  id: string;
  label: string;
  /** The key or chord, for example `Mod+Shift+P`. */
  keys: string;
}

export interface ShortcutGroup {
  id: string;
  label: string;
  shortcuts: readonly Shortcut[];
}

export interface ShortcutSheetProps extends Pick<DialogProps, 'trigger' | 'open' | 'defaultOpen' | 'onOpenChange'> {
  groups: readonly ShortcutGroup[];
  /** The global key that opens it. Set to `null` when the app handles opening. */
  hotkey?: string | null;
}

function ShortcutRow({ label, keys: shortcut }: Shortcut): React.ReactElement {
  const { keys, joint, spoken } = useShownKeys(shortcut);
  return (
    <li data-slot="shortcut-sheet-row">
      <span data-slot="shortcut-sheet-name">{label}</span>
      <span data-slot="shortcut-sheet-keys" aria-hidden="true">
        <KeyCaps keys={keys} joint={joint} slot="shortcut-sheet-key" />
      </span>
      <span data-visually-hidden="">{spoken}</span>
    </li>
  );
}

/** A searchable list of shortcuts supplied and handled by the app. */
export function ShortcutSheet({
  groups,
  trigger,
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  hotkey = '?',
}: ShortcutSheetProps): React.ReactElement {
  const { strings, locale } = useDesign();
  const { platform } = usePlatform();
  const [open, setOpen] = useControlled(controlled, defaultOpen, onOpenChange);
  const [query, setQuery] = React.useState('');
  const input = React.useRef<HTMLInputElement>(null);
  const from = React.useRef<HTMLElement | null>(null);
  const finalFocus = React.useRef<HTMLElement | null>(null);
  React.useLayoutEffect(() => {
    if (!open) from.current = null;
    else finalFocus.current = from.current;
  }, [open]);
  const [wasOpen, setWasOpen] = React.useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) setQuery('');
  }

  const onKey = React.useEffectEvent((event: KeyboardEvent) => {
    if (
      !hotkey ||
      open ||
      event.defaultPrevented ||
      event.isComposing ||
      event.repeat ||
      !matchesKeys(event, hotkey, platform)
    )
      return;
    if (
      event
        .composedPath()
        .some(
          (target) =>
            target instanceof HTMLElement &&
            (target.isContentEditable ||
              target.matches('textarea, select, [role="textbox"], [role="combobox"]') ||
              (target instanceof HTMLInputElement &&
                /^(text|search|email|password|tel|url|number)$/.test(target.type))),
        )
    )
      return;
    event.preventDefault();
    from.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOpen(true);
  });
  React.useEffect(() => {
    const listener = (event: KeyboardEvent): void => onKey(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const words = wordsOf(query);
  const visible = groups
    .map((group) => ({
      ...group,
      shortcuts: group.shortcuts.filter(({ label, keys }) => {
        const displayed = showKeys(keys, platform, strings);
        const text = foldText([label, keys, displayed.keys.join(displayed.joint), displayed.spoken].join(' ')).folded;
        return words.every((word) => text.includes(word));
      }),
    }))
    .filter(({ shortcuts }) => shortcuts.length > 0);
  return (
    <Dialog
      title={strings.shortcutSheet}
      open={open}
      onOpenChange={(next) => {
        if (next) from.current = null;
        setOpen(next);
      }}
      trigger={trigger}
      initialFocus={input}
      finalFocus={finalFocus}
    >
      <div data-slot="shortcut-sheet">
        <div data-slot="shortcut-sheet-search">
          <TextField
            ref={input}
            aria-label={strings.shortcutSearch}
            type="search"
            value={query}
            onValueChange={setQuery}
          />
        </div>
        <output data-visually-hidden="">
          {words.length
            ? strings.shortcutResults.replace(
                '{count}',
                new Intl.NumberFormat(locale).format(
                  visible.reduce((count, group) => count + group.shortcuts.length, 0),
                ),
              )
            : ''}
        </output>
        {visible.length ? (
          visible.map(({ id, label, shortcuts }) => (
            <section key={id} data-slot="shortcut-sheet-group">
              <h3 data-slot="shortcut-sheet-title">{label}</h3>
              <ul role="list" data-slot="shortcut-sheet-list">
                {shortcuts.map((shortcut) => (
                  <ShortcutRow key={shortcut.id} {...shortcut} />
                ))}
              </ul>
            </section>
          ))
        ) : (
          <div data-slot="shortcut-sheet-empty">{strings.shortcutEmpty}</div>
        )}
      </div>
    </Dialog>
  );
}
