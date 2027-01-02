import { Combobox } from '@base-ui/react/combobox';
import * as React from 'react';
import type { ChoiceOption } from '../core/choice-option';
import { KeyCaps, useShownKeys } from '../core/key-caps';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { foldOnce, type FoldedText, searchIn } from '../core/match';
import { useDesign } from '../design/provider';
import { Highlight } from '../highlight/highlight';
import { Icon } from '../icons/icon';

/*
 * What a list with a search field has in common, for `Combobox`, `Autocomplete` and `CommandPalette`. Not for apps. They
 * have other parts of Base UI for the row itself, so they make that one, with `OptionContent` in it.
 */

export interface OptionGroup<Option = ChoiceOption> {
  label: string;
  options: readonly Option[];
}

export const isGroup = <Option extends object>(entry: Option | OptionGroup<Option>): entry is OptionGroup<Option> =>
  'options' in entry;

export const flatOptions = <Option extends object>(
  entries: readonly (Option | OptionGroup<Option>)[],
): readonly Option[] => entries.flatMap((entry) => (isGroup(entry) ? entry.options : [entry]));

type Entry = ChoiceOption | OptionGroup;

export const textsOf = (option: ChoiceOption): readonly FoldedText[] =>
  foldOnce(option, ({ label, description }) => [label, description].filter((text) => typeof text === 'string'));

/** The options with the words in them, in their groups. */
export function searchOptions(entries: readonly Entry[], query: string): readonly Entry[] {
  if (query.trim() === '') return entries;
  const find = (options: readonly ChoiceOption[]): readonly ChoiceOption[] =>
    searchIn(
      options.map((item) => ({
        item,
        texts: textsOf(item),
      })),
      query,
    );
  if (!entries.some(isGroup)) return find(flatOptions(entries));
  return entries.flatMap((entry): readonly Entry[] => {
    if (!isGroup(entry)) return find([entry]);
    const options = find(entry.options);
    return options.length > 0 ? [{ ...entry, options }] : [];
  });
}

/** What the types of Base UI leave out, and its code asks for: the element whose size and place it watches. */
interface VirtualAnchor {
  contextElement: Element;
  getBoundingClientRect: () => DOMRect;
}

/**
 * Where the list hangs: from the line that people type in, as wide as the field. With many tags the field is higher than the
 * window, and below or above all of it there is no room.
 */
export function lineOf(input: HTMLInputElement | null): VirtualAnchor | null {
  const frame = input?.closest('[data-slot="field-frame"]');
  if (!input || !frame) return null;
  return {
    contextElement: frame,
    getBoundingClientRect: () => {
      const box = frame.getBoundingClientRect();
      const line = input.getBoundingClientRect();
      // The input is always in the last line. Above it there is as much of the frame as below it.
      const top = Math.max(box.top, line.top - (box.bottom - line.bottom));
      return new DOMRect(box.left, top, box.width, box.bottom - top);
    },
  };
}

/** How many rows are in the page at first, and how many come each time that people get near the end. */
const step = 100;

/**
 * Thousands of options are slow to draw and nobody reads them, so the list grows while people go down in it. Not a list
 * that takes rows away again: rows have their own height here, and the browser finds and a screen reader counts what is in
 * the page. `key` is what the list is about, and starts again when it changes.
 */
export function useGrowingList(key: string): { shown: number; more: React.RefCallback<HTMLElement> } {
  const [state, setState] = React.useState({ key, shown: step });
  const shown = state.key === key ? state.shown : step;
  const grow = React.useEffectEvent(() => setState({ key, shown: shown + step }));
  const [end, setEnd] = React.useState<HTMLElement | null>(null);
  React.useEffect(() => {
    if (!end) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some(({ isIntersecting }) => isIntersecting)) grow();
      },
      // Well before the last row, or who holds the key down would jump back to the first one.
      { root: end.closest('[data-slot="option-list"]'), rootMargin: '600px 0px' },
    );
    observer.observe(end);
    return () => observer.disconnect();
    // Again after each step, because the end can still be in view, and then nothing changes that the browser reports.
  }, [end, shown]);
  return { shown, more: setEnd };
}

/** The first rows of a list with groups. */
export function firstOf<Option extends object>(
  entries: readonly (Option | OptionGroup<Option>)[],
  count: number,
): readonly (Option | OptionGroup<Option>)[] {
  const result: (Option | OptionGroup<Option>)[] = [];
  let left = count;
  for (const entry of entries) {
    if (left <= 0) break;
    if (isGroup(entry)) {
      result.push({ ...entry, options: entry.options.slice(0, left) });
      left -= entry.options.length;
    } else {
      result.push(entry);
      left -= 1;
    }
  }
  return result;
}

/**
 * The list with these options in front, when they stand so far down that nobody would see them. Without that a chosen
 * option is not in the page, and the list opens as if nothing was chosen.
 */
export function firstOnes<Option extends object>(
  entries: readonly (Option | OptionGroup<Option>)[],
  wants: (option: Option) => boolean,
): readonly (Option | OptionGroup<Option>)[] {
  const far = new Set(flatOptions(entries).slice(step).filter(wants));
  if (far.size === 0) return entries;
  const rest = entries.flatMap((entry): readonly (Option | OptionGroup<Option>)[] => {
    if (!isGroup(entry)) return far.has(entry) ? [] : [entry];
    const options = entry.options.filter((option) => !far.has(option));
    return options.length > 0 ? [{ ...entry, options }] : [];
  });
  return [...far, ...rest];
}

export interface OptionListProps<Option extends object> {
  entries: readonly (Option | OptionGroup<Option>)[];
  /** What the list is about: the words of the search and the page. */
  about: string;
  children: (option: Option, place: { 'aria-posinset': number; 'aria-setsize': number }) => React.ReactNode;
}

/** The rows, in groups or without. */
export function OptionList<Option extends object>({
  entries,
  about,
  children,
}: OptionListProps<Option>): React.ReactElement {
  const all = flatOptions(entries);
  const total = all.length;
  const places = new Map(all.map((option, index) => [option, index + 1]));
  const { shown, more } = useGrowingList(about);
  const row = (option: Option): React.ReactNode =>
    children(option, { 'aria-posinset': places.get(option) ?? 0, 'aria-setsize': total });
  return (
    <Combobox.List data-slot="option-list">
      {firstOf(entries, shown).map((entry, index) =>
        isGroup(entry) ? (
          // oxlint-disable-next-line react/no-array-index-key -- Two groups can have the same name.
          <Combobox.Group key={`${index} ${entry.label}`} data-slot="option-group">
            <Combobox.GroupLabel data-slot="option-group-label">{entry.label}</Combobox.GroupLabel>
            {entry.options.map(row)}
          </Combobox.Group>
        ) : (
          row(entry)
        ),
      )}
      {total > shown ? <div ref={more} data-slot="option-list-more" /> : null}
    </Combobox.List>
  );
}

export interface OptionContentProps {
  option: Pick<ChoiceOption, 'description' | 'icon' | 'label'>;
  /** What people typed, to mark it in the label. */
  query: string;
  /** Has a mark for the chosen ones. Base UI knows which those are. */
  selectable?: boolean;
  /** Is a chosen one, or not, in a list without Base UI. */
  selected?: boolean;
  /** Keys that do the same, as in a `Kbd`. */
  keys?: string;
  /** The arrow of an option that opens others. */
  opens?: boolean;
}

export function OptionContent({
  option: { label, description, icon },
  query,
  selectable = false,
  selected,
  keys,
  opens = false,
}: OptionContentProps): React.ReactElement {
  return (
    <>
      {selectable ? (
        <Combobox.ItemIndicator data-slot="option-indicator" keepMounted>
          <Icon name="check" />
        </Combobox.ItemIndicator>
      ) : selected === undefined ? null : (
        <span data-slot="option-indicator" data-selected={selected ? '' : undefined} aria-hidden="true">
          <Icon name="check" />
        </span>
      )}
      {icon ? (
        <span data-slot="option-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span data-slot="option-text">
        <span data-slot="option-label">
          <Highlight text={label} query={query} />
        </span>
        {description ? <span data-slot="option-description">{description}</span> : null}
      </span>
      {keys ? <OptionKeys keys={keys} /> : null}
      {opens ? (
        <span data-slot="option-end">
          <Icon name="disclosure" />
        </span>
      ) : null}
    </>
  );
}

function OptionKeys({ keys: text }: { keys: string }): React.ReactElement {
  const { keys, joint, spoken } = useShownKeys(text);
  return (
    <>
      <kbd data-slot="option-end" aria-hidden="true">
        <KeyCaps keys={keys} joint={joint} slot="option-key" />
      </kbd>
      <span data-visually-hidden=""> {spoken}</span>
    </>
  );
}

export type SearchState = 'failed' | 'loading' | 'ready';

export interface OptionStatusProps {
  state: SearchState;
  count: number;
  query: string;
  /** In place of "Nothing found". */
  empty?: React.ReactNode;
}

/**
 * Says how the search goes: once for each answer, and not for each letter. People see it only when there is nothing to
 * choose or something to wait for, and always at the same place.
 */
export function OptionStatus({ state, count, query, empty }: OptionStatusProps): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const isEmpty = state === 'ready' && count === 0;
  const words =
    state === 'failed'
      ? strings.searchFailed
      : state === 'loading'
        ? strings.loading
        : isEmpty
          ? (empty ?? (query ? fill(strings.noMatches, { text: query }) : strings.noOptions))
          : fill(strings.optionCount, { count: numberFormatter(locale).format(count) });
  return (
    <Combobox.Status
      data-slot="option-status"
      data-loading={state === 'loading' ? '' : undefined}
      data-failed={state === 'failed' ? '' : undefined}
      data-visually-hidden={state === 'ready' && !isEmpty ? '' : undefined}
    >
      {state === 'loading' ? <Icon name="spinner" /> : state === 'failed' ? <Icon name="danger" /> : null}
      {words}
    </Combobox.Status>
  );
}

export interface LoadedOptions<Item> {
  /** Those of the last answer, until a new one is there. */
  entries: readonly Item[];
  state: SearchState;
}

/**
 * Asks for the options of a search. Waits until people stop typing, and forgets the answer to an old question. `source`
 * tells apart what is asked, for a component that asks several: the options of one never show for another. Another `load`
 * alone starts nothing, because most apps write it as a new function in each render.
 */
export function useLoadedOptions<Item>(
  load: ((query: string, signal: AbortSignal) => Promise<readonly Item[]>) | undefined,
  query: string,
  active: boolean,
  source = '',
): LoadedOptions<Item> {
  const [loaded, setLoaded] = React.useState<LoadedOptions<Item> & { query: string | null; source: string }>({
    entries: [],
    state: 'loading',
    query: null,
    source,
  });
  const isSame = loaded.source === source;
  const hasLoader = load !== undefined;
  const ask = React.useEffectEvent((signal: AbortSignal) => load?.(query, signal));
  const isFirst = !isSame || loaded.query === null;
  const wanted = active && hasLoader && (!isSame || loaded.query !== query || loaded.state === 'failed');
  React.useEffect(() => {
    if (!wanted) return;
    const control = new AbortController();
    const { signal } = control;
    const timer = window.setTimeout(
      () => {
        void (async () => {
          try {
            const entries = await ask(signal);
            if (!signal.aborted && entries) setLoaded({ entries, state: 'ready', query, source });
          } catch {
            // The words of a server are not for people. The app can log them where it asks.
            if (!signal.aborted)
              setLoaded((last) => ({
                entries: last.source === source ? last.entries : [],
                state: 'failed',
                query,
                source,
              }));
          }
        })();
      },
      isFirst ? 0 : 200,
    );
    return () => {
      window.clearTimeout(timer);
      control.abort();
    };
    // Not `wanted`: a search that failed is asked again when people type or open it again, and not at once.
    // oxlint-disable-next-line react/exhaustive-deps
  }, [active, query, source, hasLoader]);
  if (!load) return { entries: [], state: 'ready' };
  if (!isSame) return { entries: [], state: 'loading' };
  return { entries: loaded.entries, state: loaded.query === query ? loaded.state : 'loading' };
}

/** Tells the app when people see the list come or go. They can also ask for one that has nothing in it, and see none. */
export function useOpenNews(open: boolean, onOpenChange: ((open: boolean) => void) | undefined): void {
  const told = React.useRef(open);
  const tell = React.useEffectEvent(() => onOpenChange?.(open));
  React.useEffect(() => {
    if (told.current === open) return;
    told.current = open;
    tell();
  }, [open]);
}
