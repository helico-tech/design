'use client';

import * as React from 'react';
import { type FollowedLines, type LineFollower, LineFollowerContext, type LineStep } from '../core/line-follower';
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
   * with the focus, the arrow keys go on in its order, and the choice goes along. Without it they go through `items`.
   */
  children?: React.ReactNode;
  /** All that has a preview, for a `Tree` also what is in its branches. Give the same array while nothing changes. */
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
  /** The key of the thing that it shows. */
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
  const place = current === null ? undefined : places.get(current);
  const item = place === undefined ? undefined : items[place];
  /** Stays there while it closes, and until another one comes in the place of one that is gone. */
  const [held, setHeld] = React.useState<{ key: string; item: Item } | null>(null);
  if (current !== null && item !== undefined && (held?.item !== item || held.key !== current))
    setHeld({ key: current, item });
  const shown = item === undefined || current === null ? held : { key: current, item };

  const has = (key: string): boolean => places.has(key);
  const show = (key: string): void => {
    if (key !== current) setCurrent(key);
  };

  /** The lists in it. The first is the one that people used last. */
  const lists = React.useRef<FollowedLines[]>([]);
  /** People are going through the list. Until then what the app opened stays. */
  const isFollowing = React.useRef(false);
  const list = (): FollowedLines | undefined => lists.current.find((one) => has(one.key() ?? ''));
  const besideOf = (step: LineStep): string | undefined => {
    const one = place === undefined ? undefined : items[place + (step === 'next' || step === 'ArrowDown' ? 1 : -1)];
    return one === undefined ? undefined : getKey(one);
  };
  const go = (step: LineStep): void => {
    if (current === null) return;
    const lines = list();
    isFollowing.current = true;
    const next = lines ? lines.go(step, current, has) : besideOf(step);
    if (next !== undefined) show(next);
  };
  /** Only the list knows what is beside it. */
  const [ends, setEnds] = React.useState({ previous: false, next: false });
  const lookBeside = (): void => {
    if (current === null) return;
    const lines = list();
    const canGo = (step: LineStep): boolean => lines?.canGo(step, current, has) ?? besideOf(step) !== undefined;
    const next = { previous: canGo('previous'), next: canGo('next') };
    if (next.previous !== ends.previous || next.next !== ends.next) setEnds(next);
  };

  const now: Omit<LineFollower, 'connect'> = {
    onFocus: (lines, key) => {
      lists.current = [lines, ...lists.current.filter((one) => one !== lines)];
      if (!has(key)) return;
      isFollowing.current = true;
      if (open) show(key);
    },
    onPlace: (lines) => {
      const key = lines.key();
      if (!open || lines !== list() || key === undefined) return;
      if (isFollowing.current) show(key);
      lookBeside();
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
      const its = lines.key();
      if (key !== ' ' || its === undefined || !has(its)) return false;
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

  /** The line that had the focus can be gone when it closes, so the focus goes to the one where the list is then. */
  const wasInList = React.useRef(false);
  const [line] = React.useState<React.RefObject<HTMLElement | null>>(() => ({
    get current() {
      return wasInList.current ? (lists.current[0]?.element() ?? null) : null;
    },
  }));
  const begin = React.useEffectEvent(() => {
    wasInList.current = lists.current[0]?.element()?.contains(document.activeElement) ?? false;
    const key = list()?.key();
    // People went on in the list after it was closed.
    if (currentProp === undefined && isFollowing.current && key !== undefined) show(key);
  });
  React.useLayoutEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Only the list knows where it is now.
    if (open) begin();
  }, [open]);

  const lastPlace = React.useRef(0);
  const keepUp = React.useEffectEvent(() => {
    if (!open || items.length === 0) {
      // The last one is gone, and it was not that they still had to come.
      if (open && held) setOpen(false);
      return;
    }
    if (place !== undefined) {
      lastPlace.current = place;
      lookBeside();
      return;
    }
    const next = list()?.key() ?? getKey(items[Math.min(lastPlace.current, items.length - 1)]!);
    isFollowing.current = true;
    show(next);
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
      lists.current[0]?.element()?.focus({ preventScroll: true });
    setOpen(false);
  };
  const onKey = React.useEffectEvent((event: KeyboardEvent): void => {
    const { key, target } = event;
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!(target instanceof HTMLElement)) return;
    const preview = content?.querySelector('[data-slot="quick-look-preview"]');
    // What is in the preview has keys of its own, such as a film or the tabs of a sheet.
    if (preview !== target && preview?.contains(target)) return;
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
            key={shown.key}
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
          disabled={!ends.previous}
          onClick={() => go('previous')}
        />
        <IconButton
          label={strings.nextItem}
          icon={<Icon name="forward" />}
          disabled={!ends.next}
          onClick={() => go('next')}
        />
        {hasContent(its) ? <div data-slot="quick-look-actions">{its}</div> : null}
      </div>
      {/* A dialog says its title only when it opens. Beside a list the list says it. */}
      {isPeek ? null : <output data-visually-hidden="">{name}</output>}
    </div>
  );
  const shared = {
    title: name,
    open: open && shown !== null,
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
