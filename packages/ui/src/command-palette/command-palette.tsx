'use client';

import { Autocomplete } from '@base-ui/react/autocomplete';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import * as React from 'react';
import { LayerBoundary } from '../core/boundaries';
import { FocusKeeper, useFocusAfterDialog } from '../core/focus';
import { hasContent } from '../core/has-content';
import { usePlatform } from '../core/key-caps';
import { matchesKeys } from '../core/keys';
import { foldOnce, searchIn } from '../core/match';
import { useControlled } from '../core/use-controlled';
import { useFirstFocus } from '../core/use-first-focus';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';
import { layerProps } from '../layer/layer';
import {
  flatOptions,
  isGroup,
  OptionContent,
  type OptionGroup,
  OptionList,
  OptionStatus,
  useLoadedOptions,
} from '../option-list/option-list';

export interface Command {
  id: string;
  /** A verb, or the name of what it opens. */
  label: string;
  description?: string;
  icon?: React.ReactNode;
  /** Other words that people look for. They do not see them. */
  keywords?: readonly string[];
  /** Keys that do the same outside the palette, as in a `Kbd`. The app listens for them. */
  keys?: string;
  disabled?: boolean;
  /** Runs it. The palette closes first, so a dialog that this opens gets the focus. */
  onSelect?: () => void;
  /** Opens a list of its own in place of running something: "Move to", and then the berths. */
  commands?: readonly CommandEntry[];
  /** The same from a server, for the words that people type. */
  loadCommands?: (query: string, signal: AbortSignal) => Promise<readonly CommandEntry[]>;
}

export type CommandEntry = Command | OptionGroup<Command>;

export interface CommandPaletteProps {
  commands: readonly CommandEntry[];
  /**
   * The `id`s of what people used last, the newest first. They stand on top until people type. The app keeps them. One of
   * a list inside another command does not show here: without that list nobody knows what it is about.
   */
  recent?: readonly string[];
  /** After every command that ran, for example to keep `recent`. */
  onRun?: (command: Command) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Opens and closes it from everywhere on the page. `null` when the app does it. */
  hotkey?: string | null;
  placeholder?: string;
  /** In place of "Nothing found". */
  empty?: React.ReactNode;
  /** One line at the bottom, such as the keys that work here in `Kbd`s. */
  footer?: React.ReactNode;
}

/** The page as the app gives it now. The one that people opened can be of an earlier render. */
function pageNow(commands: readonly CommandEntry[], path: readonly Command[]): Command | undefined {
  let [entries, page]: [readonly CommandEntry[], Command | undefined] = [commands, undefined];
  for (const step of path) {
    page = flatOptions(entries).find(({ id }) => id === step.id) ?? step;
    entries = page.commands ?? [];
  }
  return page;
}

function search(entries: readonly CommandEntry[], query: string): readonly CommandEntry[] {
  if (query.trim() === '') return entries;
  // Without the groups: what fits best is the first one, wherever it is from.
  return searchIn(
    flatOptions(entries).map((item) => ({
      item,
      texts: foldOnce(item, ({ label, description = '', keywords = [] }) => [label, description, ...keywords]),
    })),
    query,
  );
}

/**
 * Everything that an app can do, by typing. For people who know the app: all of it must also be somewhere on a page. To
 * choose a value of a form use `Combobox`.
 */
export function CommandPalette({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  hotkey = 'Mod+K',
  ...props
}: CommandPaletteProps): React.ReactElement {
  const { portal, strings } = useDesign();
  const { platform } = usePlatform();
  const [open, setOpen] = useControlled(openProp, defaultOpen, onOpenChange);
  const firstFocus = useFirstFocus();
  const focusAfter = useFocusAfterDialog(firstFocus.ref);
  const toggle = React.useEffectEvent((event: KeyboardEvent) => {
    if (!hotkey || event.defaultPrevented || !matchesKeys(event, hotkey, platform)) return;
    // The browser has these keys too, also while people hold them.
    event.preventDefault();
    if (!event.repeat) setOpen(!open);
  });
  React.useEffect(() => {
    document.addEventListener('keydown', toggle);
    return () => document.removeEventListener('keydown', toggle);
  }, []);
  return (
    <BaseDialog.Root open={open} onOpenChange={(next) => setOpen(next)}>
      <BaseDialog.Portal container={portal}>
        <BaseDialog.Backdrop {...layerProps('backdrop')} data-slot="command-palette-backdrop" />
        <BaseDialog.Viewport data-slot="command-palette-viewport">
          <BaseDialog.Popup
            {...layerProps('modal')}
            data-slot="command-palette"
            aria-label={strings.commandPalette}
            {...firstFocus}
            finalFocus={focusAfter.finalFocus}
          >
            <FocusKeeper backRef={focusAfter.backRef} />
            <LayerBoundary>
              <Palette {...props} close={() => setOpen(false)} />
            </LayerBoundary>
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

/** What is in it. Only there while it is open, so it starts again at the first page. */
function Palette({
  commands,
  recent,
  onRun,
  placeholder,
  empty,
  footer,
  close,
}: Omit<CommandPaletteProps, 'defaultOpen' | 'hotkey' | 'onOpenChange' | 'open'> & {
  close: () => void;
}): React.ReactElement {
  const { strings } = useDesign();
  const [query, setQuery] = React.useState('');
  const [path, setPath] = React.useState<readonly Command[]>([]);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const page = pageNow(commands, path);
  const loaded = useLoadedOptions(page?.loadCommands, query, true, page?.id);

  const own = page ? (page.commands ?? []) : commands;
  const last = page || query.trim() !== '' ? [] : new Set(recent);
  const all = flatOptions(commands);
  const recentOnes = [...last].flatMap((id) => all.find((command) => command.id === id) ?? []);
  const rest = own.flatMap((entry): readonly CommandEntry[] => {
    if (!isGroup(entry)) return recentOnes.includes(entry) ? [] : [entry];
    const options = entry.options.filter((command) => !recentOnes.includes(command));
    return options.length > 0 ? [{ ...entry, options }] : [];
  });
  const entries = page?.loadCommands
    ? loaded.entries
    : [...(recentOnes.length > 0 ? [{ label: strings.recent, options: recentOnes }] : []), ...search(rest, query)];
  const options = flatOptions(entries);
  const state = page?.loadCommands ? loaded.state : 'ready';

  const go = (next: readonly Command[]): void => {
    setPath(next);
    setQuery('');
    // The way back goes away with the page, and the focus with it.
    inputRef.current?.focus();
  };
  const run = (command: Command): void => {
    if (command.commands || command.loadCommands) {
      go([...path, command]);
      return;
    }
    close();
    command.onSelect?.();
    onRun?.(command);
  };

  return (
    <Autocomplete.Root<Command>
      inline
      open
      items={options}
      filter={null}
      mode="none"
      autoHighlight="always"
      keepHighlight
      itemToStringValue={({ label }) => label}
      value={query}
      onValueChange={(text, { reason }) => {
        // A choice would write its label in the field.
        if (reason !== 'item-press') setQuery(text);
      }}
    >
      <div data-slot="command-palette-search">
        {page ? (
          <button type="button" data-slot="command-palette-page" onClick={() => go(path.slice(0, -1))}>
            <Icon name="back" />
            <span data-visually-hidden="">{strings.back} </span>
            <span data-slot="command-palette-page-label">{page.label}</span>
          </button>
        ) : (
          <span data-slot="command-palette-icon" aria-hidden="true">
            <Icon name="search" />
          </span>
        )}
        <Autocomplete.Input
          ref={inputRef}
          data-slot="command-palette-input"
          aria-label={page?.label ?? strings.commandSearch}
          placeholder={page ? strings.search : (placeholder ?? strings.commandSearch)}
          onKeyDown={(event) => {
            // The commands are still those of the last question, so nobody means the first one.
            if (event.key === 'Enter' && state === 'loading') {
              event.preventDefault();
              event.preventBaseUIHandler();
              return;
            }
            // Base UI only tells about letters that are ready, so the field can have some while `query` is empty.
            if (event.key !== 'Backspace' || event.currentTarget.value !== '' || !page || event.repeat) return;
            event.preventDefault();
            go(path.slice(0, -1));
          }}
        />
      </div>
      <OptionStatus state={state} count={options.length} query={query} empty={empty} />
      <OptionList entries={entries} about={`${page?.id ?? ''} ${query}`}>
        {(command, place) => (
          <Autocomplete.Item
            key={command.id}
            {...place}
            data-slot="option"
            value={command}
            disabled={command.disabled}
            onClick={() => run(command)}
          >
            <OptionContent
              option={command}
              query={query}
              keys={command.keys}
              opens={Boolean(command.commands ?? command.loadCommands)}
            />
          </Autocomplete.Item>
        )}
      </OptionList>
      {hasContent(footer) ? <div data-slot="command-palette-footer">{footer}</div> : null}
    </Autocomplete.Root>
  );
}
