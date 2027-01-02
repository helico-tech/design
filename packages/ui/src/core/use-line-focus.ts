import * as React from 'react';
import { isForInputMethod } from './keys';
import { type FollowedLines, LineFollowerContext } from './line-follower';
import { lineAfterKey, lineWithText } from './line-keys';
import { giveTabStops, takeTabStops } from './one-tab-stop';
import { arrivals } from './use-virtual-lines';

/** Where the keys are: a line, or a cell in it. */
export interface LinePlace {
  index: number;
  /** `null` is the line as a whole. */
  cell: number | null;
}

export interface LineFocusOptions {
  count: number;
  keyAt: (index: number) => string;
  /** How many cells the arrow keys can go into. 0 for a list, where a line is one thing. */
  cells?: number;
  direction: 'ltr' | 'rtl';
  /** Around the lines. */
  scroller: HTMLElement | null;
  /** The first tab stop is the last line, for a list that is read from its end. */
  startsAtEnd?: boolean;
  /** The first tab stop until people go to another line: the first chosen one, see `firstChosen`. */
  startsAt?: number | undefined;
  /** Brings this line into view as the first tab stop, without taking focus. */
  defaultActiveId?: string | undefined;
  /** Focus entered another line than the last time. */
  onActiveIdChange?: ((key: string) => void) | undefined;
  /**
   * What people type to go to a line. Leave it out when single letters do something else, such as E for archive. Without a
   * choice of the app nobody expects both.
   */
  textAt?: ((index: number) => string | undefined) | undefined;
  /** Where the space bar chooses, also in a `QuickLook`: on the cell of a box. */
  choosesAt?: (place: LinePlace) => boolean;
  /** The component looks at the key first. It says `true` when it did something. */
  onKey?: (event: React.KeyboardEvent<HTMLElement>, place: LinePlace) => boolean;
  /**
   * Where a key goes from a line, for things beside each other. `page` is how many lines fit below each other. Without it the
   * lines stand below each other. With `accepts` it goes on over the others, and gives `index` when there is none.
   */
  after?: (key: string, index: number, page: number, accepts?: (index: number) => boolean) => number | undefined;
  /**
   * What the app gave for a line, so that a `QuickLook` around the list can show it. `undefined` for the name of a group and
   * for what people cannot open. Leave it out where the lines are no things to look at, such as the options of a field.
   */
  thingAt?: (index: number) => unknown;
  /** The arrow keys, a letter or a press took the focus to another line. `extend` is with Shift. */
  onMove?: (index: number, how: { extend: boolean }) => void;
}

export interface LineFocus {
  /** The one tab stop. It is always a line that exists, unless there are none. */
  place: LinePlace;
  /** Puts the focus there, also when the line is not in the page yet. */
  moveTo: (index: number, cell?: number | null) => void;
  /** Every line gives its element here. */
  register: (key: string, element: HTMLElement | null) => void;
  /** For the element around the lines. */
  handlers: Pick<React.DOMAttributes<HTMLElement>, 'onBlur' | 'onFocus' | 'onKeyDown'>;
}

/** Here the arrow keys and letters belong to the control. */
const takesKeys =
  'input:not([type="checkbox"], [type="radio"], [type="button"]), textarea, select, [contenteditable], [role="combobox"], [role="slider"], [role="spinbutton"], [role="separator"]';
/** The time after which letters start a new word. */
const typingPause = 700;
/** How long lines around a far one may still change their height after a jump and the first picture of it, in milliseconds. */
const settling = 150;

type Lines = Pick<LineFocusOptions, 'count' | 'keyAt'>;

function placeOf(key: string, { count, keyAt }: Lines): number {
  for (let index = 0; index < count; index += 1) if (keyAt(index) === key) return index;
  return -1;
}

/** The first line after a lost one that is still there, or else the last one before it. */
function afterLoss(lost: string, before: Lines, now: Lines): string | undefined {
  const place = placeOf(lost, before);
  if (place === -1) return undefined;
  const left = new Set(Array.from({ length: now.count }, (_, index) => now.keyAt(index)));
  for (let index = place + 1; index < before.count; index += 1)
    if (left.has(before.keyAt(index))) return before.keyAt(index);
  for (let index = place - 1; index >= 0; index -= 1) if (left.has(before.keyAt(index))) return before.keyAt(index);
  return undefined;
}

/**
 * One tab stop for all lines, and the arrow keys in it. The line with the focus must stay in the page: give `place.index` to
 * `useVirtualLines` as one to keep. When the line is gone, also with others around it, the focus goes to the first one after it
 * that is left. When all are gone it waits for new ones, at the scroller when that is in sight.
 */
export function useLineFocus({
  count,
  keyAt,
  cells = 0,
  direction,
  scroller,
  startsAtEnd = false,
  startsAt,
  defaultActiveId,
  onActiveIdChange,
  textAt,
  choosesAt,
  onKey,
  after = (key, from, page, accepts) => {
    const next = lineAfterKey(key, from, count, page);
    const way = Math.sign((next ?? from) - from);
    if (next === undefined || !accepts || way === 0) return next;
    for (let at = next; at >= 0 && at < count; at += way) if (accepts(at)) return at;
    return from;
  },
  thingAt,
  onMove,
}: LineFocusOptions): LineFocus {
  const [initialId] = React.useState(defaultActiveId);
  const initialIndex = React.useMemo(
    () => (initialId === undefined ? -1 : placeOf(initialId, { count, keyAt })),
    [initialId, count, keyAt],
  );
  const [active, setActive] = React.useState<{ key: string | undefined } & LinePlace>({
    key: undefined,
    index: startsAtEnd ? Infinity : 0,
    cell: null,
  });
  const elements = React.useRef(new Map<string, HTMLElement>());
  const register = React.useCallback((key: string, element: HTMLElement | null) => {
    if (element) elements.current.set(key, element);
    else elements.current.delete(key);
  }, []);

  // A sort or a filter moves the line, and the keys go with it.
  let index = Math.min(
    active.key === undefined ? (initialIndex >= 0 ? initialIndex : (startsAt ?? active.index)) : active.index,
    count - 1,
  );
  if (active.key !== undefined && index >= 0 && keyAt(index) !== active.key) {
    for (let place = 0; place < count; place += 1) {
      if (keyAt(place) !== active.key) continue;
      index = place;
      break;
    }
  }
  index = Math.max(0, index);
  const activeKey = count > 0 ? keyAt(index) : undefined;
  const cell = active.cell === null || cells === 0 ? null : Math.min(active.cell, cells - 1);

  /** Whether the focus was in here. React takes a line away without a word about it. */
  const hadFocus = React.useRef(false);
  /** All lines were gone, and there is none in the page yet. */
  const wasEmpty = React.useRef(false);
  /** The line that must get the focus. It is there only in the next render. */
  const wanted = React.useRef<string | null>(null);
  /** The line that must only come in sight, because the focus is in what follows this list. */
  const shown = React.useRef<string | null>(initialId ?? null);
  /** The last line that `onActiveIdChange` heard of. A sort can give the same one another element, and that gets the focus again. */
  const said = React.useRef<string | null>(null);
  const arrival = React.useRef({ until: -Infinity, top: 0 });
  const focusOf = (line: HTMLElement): HTMLElement =>
    (cell === null ? null : line.querySelector<HTMLElement>(`:scope > [aria-colindex="${cell + 1}"]`)) ?? line;

  /** The lines of the last render. When several go at once, only they know which one came after them. */
  const known = React.useRef({ count, keyAt });

  const isMoving = React.useRef(false);
  React.useLayoutEffect(() => {
    const before = known.current;
    const now = { count, keyAt };
    known.current = now;
    if (before.keyAt === keyAt || active.key === undefined || active.key === activeKey) return;
    const next = afterLoss(active.key, before, now);
    if (next === undefined || next === activeKey) return;
    // The next render has that line, and gives it the focus.
    isMoving.current = true;
    // oxlint-disable-next-line react/set-state-in-effect -- Only when a line is gone, and refs know it only here.
    setActive({ key: next, index: placeOf(next, now), cell: active.cell });
  }, [count, keyAt, active, activeKey]);

  React.useLayoutEffect(() => {
    if (isMoving.current) {
      isMoving.current = false;
      return;
    }
    const line = activeKey === undefined ? undefined : elements.current.get(activeKey);
    const focused = document.activeElement;
    const isWaiting = wasEmpty.current && focused === scroller;
    const isLost = hadFocus.current && (focused === null || focused === document.body || isWaiting);
    if (count === 0) wasEmpty.current = true;
    else if (line) wasEmpty.current = false;
    const isShown = shown.current !== null && shown.current === activeKey;
    if (scroller && line && (isShown || (wanted.current === null ? isLost : wanted.current === activeKey))) {
      const target = focusOf(line);
      // Not `focus()` alone: it puts the line in the middle, and that makes every step a jump.
      if (!isShown) target.focus({ preventScroll: true });
      shown.current = null;
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const now = { until: Infinity, top: scroller?.scrollTop ?? 0 };
      arrival.current = now;
      if (scroller) arrivals.set(scroller, now);
      // The browser measures the new lines in its next frame, and on a busy computer that can be long after this.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          now.until = performance.now() + settling;
        }),
      );
    } else if (
      line &&
      performance.now() < arrival.current.until &&
      // Not when people have scrolled since.
      scroller?.scrollTop === arrival.current.top
    ) {
      // Lines that came with it have another height than was thought, and pushed it away.
      focusOf(line).scrollIntoView({ block: 'nearest', inline: 'nearest' });
      arrival.current.top = scroller.scrollTop;
    } else if (isLost && count === 0) {
      scroller?.focus({ preventScroll: true });
    }
    if (wanted.current === active.key) wanted.current = null;
    for (const [key, element] of elements.current) {
      if (key === activeKey) giveTabStops(element);
      else takeTabStops(element);
    }
  });

  const around = React.useContext(LineFollowerContext);
  const follower = thingAt ? around : null;
  const placeOfKey = (key: string): number => (key === activeKey ? index : placeOf(key, { count, keyAt }));
  const now: FollowedLines = {
    key: () => activeKey,
    thing: (key) => {
      const at = placeOfKey(key);
      return at === -1 ? undefined : thingAt?.(at);
    },
    element: () => {
      const line = activeKey === undefined ? undefined : elements.current.get(activeKey);
      return line ? focusOf(line) : scroller;
    },
    beside: (step, from, accepts) => {
      const start = placeOfKey(from);
      if (start === -1) return undefined;
      const isFree = (at: number): boolean => accepts(thingAt?.(at));
      let next: number | undefined = start;
      if (step === 'next')
        do next += 1;
        while (next < count && !isFree(next));
      else if (step === 'previous')
        do next -= 1;
        while (next >= 0 && !isFree(next));
      else next = after(step, start, 1, isFree);
      return next === undefined || next === start || next < 0 || next >= count ? undefined : keyAt(next);
    },
    goTo: (key, chooses) => {
      const next = placeOfKey(key);
      if (next === -1) return;
      shown.current = key;
      setActive({ key, index: next, cell });
      if (chooses) onMove?.(next, { extend: false });
    },
  };
  const latest = React.useRef(now);
  React.useLayoutEffect(() => {
    latest.current = now;
  });
  const [lines] = React.useState<FollowedLines>(() => ({
    key: () => latest.current.key(),
    thing: (...given) => latest.current.thing(...given),
    element: () => latest.current.element(),
    beside: (...given) => latest.current.beside(...given),
    goTo: (...given) => latest.current.goTo(...given),
  }));
  React.useEffect(() => follower?.connect(lines), [follower, lines]);
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- Others around the line also change where people can go from it.
  React.useEffect(() => follower?.onPlace(lines), [follower, lines, activeKey, keyAt, count]);

  const moveTo = (next: number, nextCell: number | null = cell): void => {
    wanted.current = keyAt(next);
    shown.current = null;
    setActive({ key: keyAt(next), index: next, cell: nextCell });
  };
  const typing = React.useRef({ text: '', time: -Infinity });

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>): void => {
    const { target, key } = event;
    // Escape ends the sign that people are writing, and not the field that they write it in.
    if (isForInputMethod(event)) return;
    // Popups are elsewhere in the page, and React still sends their keys here.
    if (event.defaultPrevented || !(target instanceof HTMLElement) || !scroller?.contains(target)) return;
    const line = activeKey === undefined ? undefined : elements.current.get(activeKey);
    if (!line?.contains(target)) return;
    const isInControl = target !== line && target !== focusOf(line);
    const place = { index, cell };
    if (isInControl) {
      if (key === 'Escape' && !isForInputMethod(event)) {
        event.preventDefault();
        event.stopPropagation();
        focusOf(line).focus({ preventScroll: true });
        return;
      }
      // Enter and the space bar press it.
      if (target.closest(takesKeys) || key === 'Enter' || key === ' ' || event.altKey) return;
    }
    const isTyping = textAt !== undefined && event.timeStamp - typing.current.time < typingPause;
    const isJump = event.ctrlKey || event.metaKey;
    const isInWords = isTyping && key === ' ' && !isJump;
    const isChoosing = key === ' ' && choosesAt?.(place) === true;
    if (!isInWords && ((!isChoosing && follower?.onKey(event, lines)) || onKey?.(event, place))) {
      event.preventDefault();
      return;
    }
    if (event.altKey) return;
    const sideways = direction === 'rtl' ? { ArrowLeft: 1, ArrowRight: -1 } : { ArrowLeft: -1, ArrowRight: 1 };
    const step = key === 'ArrowLeft' || key === 'ArrowRight' ? sideways[key] : 0;
    if (step !== 0 && cells > 0 && !isJump) {
      event.preventDefault();
      const next = (cell ?? -1) + step;
      if (next < cells) moveTo(index, next < 0 ? null : next);
      return;
    }
    if (cell !== null && !isJump && (key === 'Home' || key === 'End')) {
      event.preventDefault();
      moveTo(index, key === 'Home' ? 0 : cells - 1);
      return;
    }
    // Ctrl or Command with an arrow belongs to the browser or the app.
    if (isJump && key !== 'Home' && key !== 'End') return;
    const page = Math.max(1, Math.floor((scroller.clientHeight * 0.9) / Math.max(1, line.offsetHeight)));
    const next = after(key, index, page);
    if (next !== undefined) {
      event.preventDefault();
      if (next !== index) {
        moveTo(next);
        onMove?.(next, { extend: event.shiftKey });
      }
      return;
    }
    if (!textAt || isJump || key.length !== 1) return;
    const typed = isTyping ? typing.current.text + key : key;
    // The space bar chooses, unless it is in the middle of words.
    if (typed === ' ') return;
    typing.current = { text: typed, time: event.timeStamp };
    event.preventDefault();
    const found = lineWithText(typed, index, count, textAt);
    if (found === -1 || found === index) return;
    moveTo(found);
    onMove?.(found, { extend: false });
  };

  return {
    place: { index, cell },
    moveTo,
    register,
    handlers: {
      onKeyDown,
      onFocus: ({ target }) => {
        for (const [key, element] of elements.current) {
          if (!element.contains(target)) continue;
          hadFocus.current = true;
          follower?.onFocus(lines, key);
          // The remembered line can come later, when a filter goes. Then it is one as all others.
          if (key !== shown.current) shown.current = null;
          if (key !== said.current) onActiveIdChange?.(key);
          said.current = key;
          const own = cells > 0 && target.parentElement === element ? target.getAttribute('aria-colindex') : null;
          // A control in the line does not change where the keys are in it.
          const isInside = target !== element && own === null && key === activeKey;
          const inCell = isInside ? cell : own === null ? null : Number(own) - 1;
          // By its name, or the keys go to another line when one comes above it.
          if (key === active.key && inCell === cell) return;
          let place = index;
          while (place < count && keyAt(place) !== key) place += 1;
          if (place === count) place = 0;
          while (place < count && keyAt(place) !== key) place += 1;
          setActive({ key, index: place, cell: inCell });
          return;
        }
      },
      // React says nothing about a line that it takes away, so this is only when people go elsewhere.
      onBlur: ({ relatedTarget, currentTarget }) => {
        if (!(relatedTarget instanceof Node) || !currentTarget.contains(relatedTarget)) hadFocus.current = false;
      },
    },
  };
}
