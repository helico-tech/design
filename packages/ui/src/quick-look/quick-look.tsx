'use client';

import * as React from 'react';
import { type FollowedLines, type LineFollower, LineFollowerContext, type LineStep } from '../core/line-follower';
import { isFocusLost } from '../core/focus';
import { hasContent } from '../core/has-content';
import { ScrollPart } from '../core/scroll-part';
import { useControlled } from '../core/use-controlled';
import { useHydrated } from '../core/use-hydrated';
import { usePhone } from '../core/use-phone';
import { useDesign } from '../design/provider';
import { Dialog } from '../dialog/dialog';
import { FloatingPanel, type FloatingPanelPosition } from '../floating-panel/floating-panel';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { Preview } from './preview';
import type { quickLookSpec } from './quick-look.spec';

export interface QuickLookProps<Item, Data = undefined> {
  /**
   * The `CollectionGrid`, `List`, `Tree` or `DataTable` with the things. The space bar opens and closes the preview of the one
   * with the focus, and the arrow keys go on in its order. Ctrl with the space bar chooses there, and so does the space bar
   * alone in the cell of a box. What the list says is off does not open. The choice goes along, but not in a list with `boxes`
   * or `selectable`: people collected those for something else. Without a list the keys go through `items`.
   */
  children?: React.ReactNode;
  /**
   * All that has a preview, for a `Tree` also what is in its branches. The same objects as in the list: that is how it knows
   * which list is about them. Give the same array while nothing changes.
   */
  items: readonly Item[];
  /** The same as in the list. */
  getKey: (item: Item) => string;
  /** The title. */
  getName: (item: Item) => string;
  /** `data` is what `loadPreview` gave. */
  renderPreview: (item: Item, data: Data) => React.ReactNode;
  /**
   * For what must come from elsewhere. Asked once each time that people stop at a thing. The signal ends when they go on, and
   * an answer that comes after that is not shown.
   */
  loadPreview?: (item: Item, signal: AbortSignal) => Promise<Data>;
  /** For things that can change under the same key, such as the number of a revision. Another one is loaded again. */
  getVersion?: (item: Item) => number | string;
  /** Buttons for the thing, such as "Download". */
  actions?: (item: Item) => React.ReactNode;
  /**
   * `peek` is a panel beside the list, which keeps the focus: people go on there. On a phone there is no room for that, and it
   * is a dialog too.
   */
  mode?: (typeof quickLookSpec.attributes.mode)[number];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The key of the thing that it shows. One that is not in `items` yet, as from an address, opens when it is there. */
  current?: string | null;
  defaultCurrent?: string | null;
  onCurrentChange?: (key: string | null) => void;
}

const controls = 'a, button, input, select, textarea, summary, audio, video, [contenteditable]';
const scrolls = (element: HTMLElement): boolean =>
  element.scrollHeight > element.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(element).overflowY);
/** Of a `FloatingPanel` with its usual size, and the room around it. */
const panelRoom = 360 + 16;

/** A large preview of one thing in a list, without leaving the list. For facts that stay beside it use `Inspector`. */
export function QuickLook<Item, Data = undefined>({
  children,
  items,
  getKey,
  getName,
  renderPreview,
  loadPreview,
  getVersion,
  actions,
  mode = 'dialog',
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  current: currentProp,
  defaultCurrent = null,
  onCurrentChange,
}: QuickLookProps<Item, Data>): React.ReactElement {
  const { direction, strings } = useDesign();
  const isPhone = usePhone();
  const isHydrated = useHydrated();
  const isPeek = mode === 'peek' && !isPhone;
  const [open, setOpen] = useControlled(openProp, defaultOpen, onOpenChange);
  const [current, setCurrent] = useControlled<string | null>(currentProp, defaultCurrent, onCurrentChange);
  const places = React.useMemo(() => new Map(items.map((item, index) => [getKey(item), index])), [items, getKey]);
  const known = React.useMemo(() => new Set<unknown>(items), [items]);
  const has = (thing: unknown): boolean => known.has(thing);
  const place = current === null ? undefined : places.get(current);
  const item = place === undefined ? undefined : items[place];
  /** Stays there while it closes, and until another one comes in the place of one that is gone. */
  const [held, setHeld] = React.useState<{ key: string; item: Item } | null>(null);
  const found = item === undefined || current === null ? null : { key: current, item };
  if (found && (held === null || held.item !== found.item || held.key !== found.key)) setHeld(found);
  const shown = found ?? held;
  const isGone = found === null && current !== null && held?.key === current;

  const show = (key: string): void => {
    if (key !== current) setCurrent(key);
  };

  /** The lists in it. The first is the one that people used last. */
  const lists = React.useRef<FollowedLines[]>([]);
  /** Where each list was. So it is asked once for each move, also when the app does not want it. */
  const told = React.useRef(new WeakMap<FollowedLines, string>());
  /** People went through a list. Until then what the app opened stays. */
  const isFollowing = React.useRef(false);
  /** The buttons in a panel went on, and then no list says the name. */
  const [isFromPanel, setFromPanel] = React.useState(false);
  const keyIn = (lines: FollowedLines | undefined): string | undefined => {
    const key = lines?.key();
    return key !== undefined && has(lines?.thing(key)) ? key : undefined;
  };
  const listWith = (key: string): FollowedLines | undefined => lists.current.find((one) => has(one.thing(key)));
  const besideOf = (step: LineStep): string | undefined => {
    if (current === null) return undefined;
    const lines = listWith(current);
    if (lines) return lines.beside(step, current, has);
    const one = place === undefined ? undefined : items[place + (step === 'next' || step === 'ArrowDown' ? 1 : -1)];
    return one === undefined ? undefined : getKey(one);
  };
  const go = (step: LineStep): void => {
    const next = besideOf(step);
    if (next === undefined) return;
    setFromPanel(true);
    show(next);
  };
  /** Only the list knows what is beside it. */
  const [ends, setEnds] = React.useState<{ previous?: string | undefined; next?: string | undefined }>({});
  const lookBeside = (): void => {
    const next = { previous: besideOf('previous'), next: besideOf('next') };
    if (next.previous !== ends.previous || next.next !== ends.next) setEnds(next);
  };
  /** People went to a line of the list. */
  const followTo = (lines: FollowedLines, key: string): void => {
    if (told.current.get(lines) === key) return;
    told.current.set(lines, key);
    if (!open || !has(lines.thing(key))) return;
    setFromPanel(false);
    show(key);
  };

  const now: Omit<LineFollower, 'connect'> & { listWith: typeof listWith } = {
    listWith,
    onFocus: (lines, key) => {
      if (!has(lines.thing(key))) return;
      lists.current = [lines, ...lists.current.filter((one) => one !== lines)];
      isFollowing.current = true;
      followTo(lines, key);
    },
    onPlace: (lines) => {
      const key = lines.key();
      if (!open || key === undefined) return;
      // Not when the list changed by itself, and not when the one that it shows is gone: that is no move of people.
      if (lines.element()?.contains(document.activeElement) && place !== undefined) followTo(lines, key);
      else told.current.set(lines, key);
      if (place !== undefined) lookBeside();
    },
    onKey: (event, lines) => {
      const { key } = event;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false;
      if (key === 'Escape' && open) {
        // The nearest thing closes, and nothing around it.
        event.stopPropagation();
        setOpen(false);
        return true;
      }
      const its = key === ' ' ? keyIn(lines) : undefined;
      if (its === undefined) return false;
      // Who holds the key does not want to see it come and go.
      if (event.repeat) return true;
      if (!open) show(its);
      setOpen(!open);
      return true;
    },
  };
  const latest = React.useRef(now);
  React.useLayoutEffect(() => {
    latest.current = now;
  });
  const [follower] = React.useState<LineFollower>(() => ({
    connect: (lines) => {
      lists.current = [...lists.current, lines];
      return () => {
        lists.current = lists.current.filter((one) => one !== lines);
      };
    },
    onFocus: (...given) => latest.current.onFocus(...given),
    onPlace: (...given) => latest.current.onPlace(...given),
    onKey: (...given) => latest.current.onKey(...given),
  }));

  /** The line that had the focus can be gone when it closes, so the focus goes to where the list is then. */
  const opener = React.useRef<FollowedLines | undefined>(undefined);
  /** What it shows, when a link opened it and nothing had the focus: then that goes to the list with the thing. */
  const linked = React.useRef<string | null>(null);
  const [line] = React.useState<React.RefObject<HTMLElement | null>>(() => ({
    get current() {
      if (linked.current === null) return opener.current?.element() ?? null;
      return (latest.current.listWith(linked.current) ?? lists.current[0])?.element() ?? null;
    },
  }));
  /** What it has shown since it opened. Only when that changes does the choice go along: the app can refuse a move. */
  const before = React.useRef<string | null>(null);
  const wasOpen = React.useRef(false);
  const takeListAlong = React.useEffectEvent(() => {
    const isNew = open && !wasOpen.current;
    wasOpen.current = open;
    if (!open) before.current = null;
    if (isNew) {
      opener.current = lists.current.find((one) => one.element()?.contains(document.activeElement));
      linked.current = isFocusLost() ? current : null;
      const key = keyIn(lists.current[0]);
      // People went on in the list after it was closed.
      if (currentProp === undefined && isFollowing.current && key !== undefined && key !== current) {
        show(key);
        return;
      }
    }
    if (!open || !found) return;
    const isMove = before.current !== null && before.current !== found.key;
    before.current = found.key;
    if (linked.current !== null) linked.current = found.key;
    const lines = listWith(found.key);
    if (!lines) return;
    told.current.set(lines, found.key);
    // The keys of people in the list did all of it already.
    if (lines.key() === found.key && (!isMove || lines.element()?.contains(document.activeElement))) return;
    lines.goTo(found.key, isMove);
  });
  const foundKey = found?.key;
  React.useLayoutEffect(() => takeListAlong(), [open, foundKey]);
  // The lists say that they are there after that, and one in which a link opened something goes to it too.
  React.useEffect(() => takeListAlong(), []);

  const lastPlace = React.useRef(0);
  /** It asks once for another one. */
  const hasAsked = React.useRef(false);
  const keepUp = React.useEffectEvent(() => {
    if (!open || place !== undefined) {
      hasAsked.current = false;
      if (place === undefined) return;
      lastPlace.current = place;
      if (open) lookBeside();
      return;
    }
    // One that was never there can still come.
    if (hasAsked.current || (current !== null && !isGone)) return;
    const last = items[Math.min(lastPlace.current, items.length - 1)];
    if (last === undefined) {
      // The last one is gone.
      if (isGone) {
        hasAsked.current = true;
        setOpen(false);
      }
      return;
    }
    hasAsked.current = true;
    const beside = [ends.next, ends.previous].find((key) => key !== undefined && places.has(key));
    show((isGone ? beside : keyIn(lists.current[0])) ?? getKey(last));
  });
  // oxlint-disable-next-line react/set-state-in-effect -- Only the lists know what is beside it, and where they are now.
  React.useEffect(() => keepUp());

  const box = React.useRef<HTMLDivElement | null>(null);
  const [content, setContent] = React.useState<HTMLElement | null>(null);
  const setBox = React.useCallback((element: HTMLDivElement | null) => {
    box.current = element;
    setContent(element);
  }, []);
  const close = (): void => {
    // The focus can be in the panel, and would go to the start of the page.
    if (isPeek && content?.closest('[role="dialog"]')?.contains(document.activeElement))
      (opener.current ?? (current === null ? undefined : listWith(current)))?.element()?.focus({ preventScroll: true });
    setOpen(false);
  };
  const onKey = React.useEffectEvent((event: KeyboardEvent): void => {
    const { key, target } = event;
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    if (!(target instanceof HTMLElement)) return;
    // What is in the preview and beside the buttons has keys of its own, such as a film, a field or a group of buttons.
    const part = target.parentElement?.closest('[data-slot="quick-look-preview"], [data-slot="quick-look-actions"]');
    if (part && content?.contains(part)) return;
    if (key === ' ') {
      if (target.closest(controls)) return;
      event.preventDefault();
      if (!event.repeat) close();
      return;
    }
    // In a panel the arrow keys move the panel, and the list has its own.
    if (isPeek) return;
    const forward = direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const back = direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    // These read on in a long text that has the focus.
    const isUpOrDown = (key === 'ArrowDown' || key === 'ArrowUp') && !scrolls(target);
    const step = key === forward ? 'next' : key === back ? 'previous' : isUpOrDown ? key : undefined;
    if (!step) return;
    event.preventDefault();
    go(step);
  });
  // Around the title and the button that closes too. React hears the keys there only through the list around it.
  React.useEffect(() => {
    const layer = content?.closest<HTMLElement>('[role="dialog"]');
    if (!layer) return;
    const listen = (event: KeyboardEvent): void => onKey(event);
    layer.addEventListener('keydown', listen);
    return () => layer.removeEventListener('keydown', listen);
  }, [content]);

  const [position, setPosition] = React.useState<FloatingPanelPosition>();
  const atSide = isHydrated && direction === 'ltr' ? document.documentElement.clientWidth - panelRoom : 16;

  const name = shown ? getName(shown.item) : '';
  const its = shown ? actions?.(shown.item) : undefined;
  const body = (
    <div ref={setBox} tabIndex={-1} data-slot="quick-look" data-mode={isPeek ? 'peek' : 'dialog'}>
      <ScrollPart slot="quick-look-preview">
        {shown ? (
          <Preview
            // Another version is another preview: nothing of the old one stays.
            key={JSON.stringify([shown.key, getVersion?.(shown.item)])}
            item={shown.item}
            load={loadPreview}
            render={renderPreview}
            onRetry={() => box.current?.focus({ preventScroll: true })}
          />
        ) : null}
      </ScrollPart>
      <div data-slot="quick-look-bar">
        <IconButton
          label={strings.previousItem}
          icon={<Icon name="back" />}
          disabled={ends.previous === undefined}
          onClick={() => go('previous')}
        />
        <IconButton
          label={strings.nextItem}
          icon={<Icon name="forward" />}
          disabled={ends.next === undefined}
          onClick={() => go('next')}
        />
        {hasContent(its) ? <div data-slot="quick-look-actions">{its}</div> : null}
      </div>
      {/* A dialog says its title only when it opens. Beside a list the list says it, when the focus is there. */}
      <output data-visually-hidden="">{isPeek && !isFromPanel ? null : name}</output>
    </div>
  );
  const shared = {
    title: name,
    open: open && (found !== null || isGone),
    onOpenChange: (next: boolean) => (next ? setOpen(true) : close()),
  };
  return (
    <>
      <LineFollowerContext value={follower}>{children}</LineFollowerContext>
      {isPeek ? (
        <FloatingPanel {...shared} resizable position={position ?? { x: atSide, y: 64 }} onPositionChange={setPosition}>
          {body}
        </FloatingPanel>
      ) : (
        <Dialog {...shared} size="lg" initialFocus={box} finalFocus={line}>
          {body}
        </Dialog>
      )}
    </>
  );
}
