import { elementScroll, useVirtualizer, type VirtualItem, type VirtualizerOptions } from '@tanstack/react-virtual';
import * as React from 'react';
import { useHydrated } from './use-hydrated';
import { usePrinting } from './use-printing';

/** What stands in the page: a few lines, or empty room as high as the lines that are left out there. */
export type LinePart =
  | { kind: 'lines'; id: string; indexes: readonly number[] }
  | { kind: 'space'; id: string; size: number };

export interface VirtualLinesOptions {
  count: number;
  /** Of a line, the same after a sort. The height of a line is remembered by it. Give the same function while nothing changes. */
  keyAt: (index: number) => string;
  /** What scrolls. */
  scroller: HTMLElement | null;
  /** The height of a line before anything is measured, in pixels. After that it is the average of the first lines. */
  estimate: number;
  /** Include the non-collapsing block margins of a line when leaving space in its place. */
  includeMargins?: boolean;
  /** Lines that stay in the page wherever people scroll: the one with the focus, the one that is dragged. */
  keep?: readonly number[];
  /** Up to this many all of them are in the page, and the browser can find words in them and print them. */
  minimum?: number;
  /** Starts at the end, and stays there when lines come below it, if people are there. For a conversation. */
  follow?: boolean;
  /** Lines that come above what people read do not move it. */
  holdPlace?: boolean;
  /** So many lines more than people see, above and below. Fewer when a line is high or has much in it. */
  overscan?: number;
  /** So many lines come and go at once. Even, so that `:nth-child` gives the same lines another ground wherever people are. */
  atOnce?: number;
}

export interface VirtualLines {
  /**
   * Each part is an element around its lines, without a `data-slot` when `isVirtual`. Always draw them in the same place and
   * with their `id` as the key: then the lines stay when there are more than `minimum`, with the focus and the words in them.
   */
  parts: readonly LinePart[];
  /** For the element of each line, which needs `data-index`. */
  measure: (element: HTMLElement | null) => void;
  isVirtual: boolean;
  /** From the first line, in pixels, also of a line that is not in the page. `undefined` when all of them are in it. */
  extentOf: (index: number) => { start: number; end: number } | undefined;
  /** Scrolls until this line is the first one in sight. */
  showFirst: (index: number) => void;
}

/** Enough to fill a window before anything is measured, and what is in the HTML of a server. */
const first = 24;
/** On paper nobody can scroll. More than this takes a browser too long. */
const mostPrinted = 1000;
const measureWithMargins: VirtualizerOptions<HTMLElement, HTMLElement>['measureElement'] = (element, entry) => {
  const { marginBlockStart, marginBlockEnd } = getComputedStyle(element);
  const height = entry?.borderBoxSize[0]?.blockSize ?? element.getBoundingClientRect().height;
  return height + Number.parseFloat(marginBlockStart) + Number.parseFloat(marginBlockEnd);
};

/**
 * Where a key has brought a list. Lines that are measured later make the list scroll by itself, and the place goes along. So
 * a list that stands elsewhere is one that people have scrolled.
 */
export const arrivals = new WeakMap<Element, { top: number }>();
const scrollToFn: VirtualizerOptions<HTMLElement, HTMLElement>['scrollToFn'] = (offset, options, instance) => {
  const scroller = instance.scrollElement;
  const arrival = scroller ? arrivals.get(scroller) : undefined;
  const isThere = arrival?.top === scroller?.scrollTop;
  elementScroll(offset, options, instance);
  if (scroller && arrival && isThere) arrival.top = scroller.scrollTop;
};

/**
 * Only the lines on the screen, in the normal flow with empty room between them. So the lines of a table are still lines of
 * that table, and a line that has the focus can stay in the page when people scroll away from it: without that the focus is
 * lost, and the keys do nothing any more.
 *
 * The lines come and go in small parts, each in an element of its own. A line that comes or goes by itself makes Chromium
 * look at every cell of the table again, because of rules such as `[data-slot='menu-group'] + [data-slot='menu-group']`
 * anywhere in the page: it asks that for each `data-slot` that stands before another one. So a part has none, and the
 * first and the last part are always room, also when that is 0 pixels high.
 *
 * With few lines they are all in one part, or a line that gets another place would be made again, with the words that
 * people type in it. When there come more than `minimum`, that part stays as it is until nobody sees any of its lines.
 */
export function useVirtualLines({
  count,
  keyAt,
  scroller,
  estimate,
  includeMargins = false,
  keep = [],
  minimum = 50,
  follow = false,
  holdPlace = false,
  overscan: more = 6,
  atOnce = 4,
}: VirtualLinesOptions): VirtualLines {
  // The package gives the same object each time and changes what is in it, which the compiler cannot see.
  'use no memo';
  const partOf = (index: number): number => Math.floor(index / atOnce);
  const hydrated = useHydrated();
  const isPrinting = usePrinting();
  const isVirtual = count > (isPrinting ? Math.max(minimum, mostPrinted) : minimum);
  const [average, setAverage] = React.useState<{ of: number; size: number }>();
  const size = average?.of === estimate ? average.size : estimate;
  const shown = React.useRef<readonly LinePart[]>([]);
  // oxlint-disable-next-line react-hooks/refs -- What is in the page now decides what may stay in it.
  const inPage = hydrated && scroller ? shown.current : [];
  const whole = Math.min(
    count,
    partOf(linesOf(inPage[0]?.id === 'start' ? inPage[1] : inPage[0]) + atOnce - 1) * atOnce,
  );
  // oxlint-disable-next-line react/incompatible-library -- That is why this hook is not compiled.
  const virtualizer = useVirtualizer({
    count,
    enabled: isVirtual,
    getScrollElement: () => scroller,
    estimateSize: () => size,
    getItemKey: keyAt,
    overscan: more,
    // Applying a new size moves scroll space and can resize the observed list itself.
    useAnimationFrameWithResizeObserver: true,
    ...(includeMargins ? { measureElement: measureWithMargins } : {}),
    scrollToFn,
    ...(follow || holdPlace ? { anchorTo: 'end' as const, followOnAppend: follow } : {}),
    rangeExtractor: ({ startIndex, endIndex, overscan }) => {
      const wanted = new Set(keep.filter((index) => index >= 0 && index < count).map(partOf));
      for (let part = partOf(Math.max(0, startIndex - overscan)); part <= partOf(endIndex + overscan); part += 1)
        wanted.add(part);
      if (Math.min(...wanted) * atOnce < whole) for (let part = 0; part * atOnce < whole; part += 1) wanted.add(part);
      return [...wanted]
        .toSorted((a, b) => a - b)
        .flatMap((part) => indexesUpTo(atOnce).map((place) => part * atOnce + place))
        .filter((index) => index < count);
    },
  });
  // Another density or another height of the rows: what was measured says nothing any more.
  const known = React.useRef({ estimate, size });
  React.useLayoutEffect(() => {
    const before = known.current;
    known.current = { estimate, size };
    if (before.estimate !== estimate) virtualizer.measure();
    else if (before.size !== size) virtualizer.measure({ keepMeasured: true });
  }, [estimate, size, virtualizer]);
  // Lines that were all in the page until now stand where they stand. The sum must know how high each is before the first of
  // them goes away, or the others jump. So it may not scroll for it either.
  const wasVirtual = React.useRef(isVirtual);
  React.useLayoutEffect(() => {
    if (wasVirtual.current === isVirtual) return;
    wasVirtual.current = isVirtual;
    if (!isVirtual) return;
    const { shouldAdjustScrollPositionOnItemSizeChange: before } = virtualizer;
    virtualizer.shouldAdjustScrollPositionOnItemSizeChange = () => false;
    // A copy: a line that got another key goes out of the map and comes back at its end, and this would never stop.
    const elements = Array.from(virtualizer.elementsCache.values());
    for (const element of elements) virtualizer.measureElement(element);
    virtualizer.shouldAdjustScrollPositionOnItemSizeChange = before;
  }, [isVirtual, virtualizer]);
  // Once, or the bar at the side would jump all the time when lines have different heights. The first line is why it stops.
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- What was measured is not in React.
  React.useLayoutEffect(() => {
    if (!isVirtual || average?.of === estimate) return;
    const measured = [...virtualizer.itemSizeCache.values()];
    if (measured.length === 0) return;
    // oxlint-disable-next-line react/set-state-in-effect
    setAverage({ of: estimate, size: measured.reduce((sum, one) => sum + one, 0) / measured.length });
  });
  // Not before the average is known, because that moves the end.
  const isAtStart = React.useRef(true);
  React.useLayoutEffect(() => {
    if (!follow || !isVirtual || !average || !isAtStart.current) return;
    isAtStart.current = false;
    virtualizer.scrollToEnd();
  }, [follow, isVirtual, average, virtualizer]);

  const { measureElement: measure } = virtualizer;
  const items = isVirtual ? virtualizer.getVirtualItems() : [];
  const parts = isVirtual
    ? virtualParts(count, items, inPage, whole, atOnce, () => virtualizer.getTotalSize())
    : count <= minimum && inPage.every(({ id }) => id === 'all')
      ? allParts(count, count, atOnce)
      : allParts(count, whole, atOnce);
  React.useLayoutEffect(() => {
    shown.current = parts;
  });
  return {
    parts,
    measure,
    isVirtual,
    extentOf: (index) => (isVirtual ? virtualizer.measurementsCache[index] : undefined),
    showFirst: (index) => virtualizer.scrollToIndex(index, { align: 'start' }),
  };
}

function virtualParts(
  count: number,
  items: readonly VirtualItem[],
  before: readonly LinePart[],
  whole: number,
  atOnce: number,
  totalSize: () => number,
): readonly LinePart[] {
  const partOf = (index: number): number => Math.floor(index / atOnce);
  // It gives no lines before it knows the height of the place, and then all of them would go away and come back. So those that
  // are in the page stay, or there are as many as in the HTML of a server.
  if (items.length === 0) {
    const same = before.flatMap((part): LinePart[] => {
      if (part.kind === 'space') return [part];
      const indexes = part.indexes.filter((index) => index < count);
      return indexes.length > 0 ? [{ ...part, indexes }] : [];
    });
    return same.some(({ kind }) => kind === 'lines') ? same : allParts(Math.min(first, count), 0, atOnce);
  }
  const parts: LinePart[] = [{ kind: 'space', id: 'start', size: 0 }];
  let [end, next] = [0, 0];
  const leaveRoom = (room: number, id: string): void => {
    if (parts.length === 1) parts[0] = { kind: 'space', id: 'start', size: room };
    else parts.push({ kind: 'space', id, size: room });
  };
  for (const { index, start, end: itsEnd } of items) {
    if (index !== next) leaveRoom(start - end, `before-${partOf(index)}`);
    const id = index < whole ? 'all' : `part-${partOf(index)}`;
    const last = parts.at(-1);
    if (last?.kind === 'lines' && last.id === id)
      parts[parts.length - 1] = { ...last, indexes: [...last.indexes, index] };
    else parts.push({ kind: 'lines', id, indexes: [index] });
    [end, next] = [itsEnd, index + 1];
  }
  parts.push({ kind: 'space', id: 'end', size: totalSize() - end });
  return parts;
}

const indexesUpTo = (count: number): number[] => Array.from({ length: count }, (_, index) => index);

/** How many lines are in the part that has all of them, if this is that one. */
const linesOf = (part: LinePart | undefined): number =>
  part?.kind === 'lines' && part.id === 'all' ? part.indexes.length : 0;

/** `count` lines, of which the first `whole` are in one part. */
function allParts(count: number, whole: number, atOnce: number): LinePart[] {
  const parts = indexesUpTo(Math.ceil(count / atOnce)).map((part) => ({
    kind: 'lines' as const,
    id: `part-${part}`,
    indexes: indexesUpTo(atOnce)
      .map((place) => part * atOnce + place)
      .filter((index) => index >= whole && index < count),
  }));
  const rest = parts.filter(({ indexes }) => indexes.length > 0);
  return whole > 0 ? [{ kind: 'lines', id: 'all', indexes: indexesUpTo(whole) }, ...rest] : rest;
}
