import * as React from 'react';

/**
 * Things in one row share its width, and some can do with less: a path keeps only the way back, a toolbar moves actions
 * into a menu. A room lets them give way in a fixed order. Each time they all begin with everything, so what people see
 * depends on the width and not on how the window came to it.
 */
export interface RoomMember {
  /** The lowest gives way first. */
  order: number;
  /** Takes back everything that it gave up. */
  reset: () => void;
  /** Gives up what does not fit, in the page as it is now. */
  fit: () => void;
  /** Looks at what is left, after everybody gave way. Changes no sizes that others look at. */
  finish?: () => void;
}

export interface Room {
  /** The row. Its width says how much there is to share. */
  element: HTMLElement | null;
  /** For a toolbar here. A path is always 0. */
  order: number;
  /** Whether something that comes first, such as the title, is being cut. */
  crowded: () => boolean;
  /** For toolbars where the pressed action is the one that is open. It gives way after the others. */
  keepsPressed: boolean;
  join: (member: RoomMember) => () => void;
  /** Fits all members again. */
  measure: () => void;
}

/** `null`: alone, with the room of the parent element. */
export const RoomContext: React.Context<Room | null> = React.createContext<Room | null>(null);

/**
 * Observers after this one in the same round get the sizes of the last layout that was made. Without a new one they hear
 * about the page while everything had its room back, and the browser reports a loop.
 */
const settleLayout = (element: HTMLElement | null): unknown => element?.offsetHeight;

export function createRoom(element: HTMLElement | null, crowded: () => boolean): Room {
  const members = new Set<RoomMember>();
  return {
    element,
    order: 1,
    crowded,
    keepsPressed: false,
    join: (member) => {
      members.add(member);
      return () => members.delete(member);
    },
    measure: () => {
      for (const { reset } of members) reset();
      for (const { fit } of [...members].toSorted((a, b) => a.order - b.order)) fit();
      for (const { finish } of members) finish?.();
      settleLayout(element);
    },
  };
}

/** Whether the children stick out of an element. By their boxes, because rings and pointer targets may stick out. */
export function sticksOut(root: HTMLElement): boolean {
  const boxes = [...root.children].map((child) => child.getBoundingClientRect()).filter(({ width }) => width > 0);
  const start = Math.min(...boxes.map(({ left }) => left));
  const end = Math.max(...boxes.map(({ right }) => right));
  // Browsers round to parts of a pixel.
  return end - start > root.getBoundingClientRect().width + 0.5;
}

/** Whether the words of an element do not fit. `scrollWidth` is in whole pixels, but dots come for a part of one. */
export function isCut(element: Element): boolean {
  const words = document.createRange();
  words.selectNodeContents(element);
  const { paddingInlineStart, paddingInlineEnd, borderInlineStartWidth, borderInlineEndWidth } =
    getComputedStyle(element);
  const around = [paddingInlineStart, paddingInlineEnd, borderInlineStartWidth, borderInlineEndWidth]
    .map(Number.parseFloat)
    .reduce((sum, one) => sum + one, 0);
  return words.getBoundingClientRect().width > element.getBoundingClientRect().width - around + 0.02;
}

/** What `useRoom` gives back: fits everything in the room again. For changes that no render and no size tells about. */
type Measure = () => void;

/** Makes a component a member of its room. Measures before the first paint, and again when the room changes. */
export function useRoom(
  root: HTMLElement | null,
  {
    order,
    deferResize,
    reset,
    fit,
    finish,
  }: {
    order?: number;
    /** A wrapping member can change its parent's height while fitting. */
    deferResize?: boolean;
    reset: (root: HTMLElement) => void;
    fit: (root: HTMLElement) => void;
    finish?: (root: HTMLElement) => void;
  },
): React.RefObject<Measure> {
  const room = React.useContext(RoomContext);
  const place = order ?? room?.order ?? 0;
  const onReset = React.useEffectEvent(() => {
    if (root) reset(root);
  });
  const onFit = React.useEffectEvent(() => {
    if (root) fit(root);
  });
  const onFinish = React.useEffectEvent(() => {
    if (root) finish?.(root);
  });
  const measureRef = React.useRef<Measure>(() => undefined);

  React.useLayoutEffect(() => {
    if (!room) {
      measureRef.current = () => {
        onReset();
        onFit();
        onFinish();
        settleLayout(root);
      };
      return;
    }
    measureRef.current = room.measure;
    return room.join({ order: place, reset: () => onReset(), fit: () => onFit(), finish: () => onFinish() });
  }, [root, room, place]);

  // Every time, because anything inside can have another width now.
  React.useLayoutEffect(() => measureRef.current());

  const roomElement = room ? room.element : (root?.parentElement ?? null);
  React.useLayoutEffect(() => {
    if (!root) return;
    let frame = 0;
    const observer = new ResizeObserver((entries) => {
      cancelAnimationFrame(frame);
      // When only the content changed, giving way would change the same box once more in one round, which the browser
      // reports as an error of the page.
      if (!deferResize && entries.some(({ target }) => target !== root)) measureRef.current();
      else frame = requestAnimationFrame(() => measureRef.current());
    });
    observer.observe(root);
    if (roomElement) observer.observe(roomElement);
    // A font that comes late makes the words of a cut title wider, and the size of no box says so.
    const onFonts = (): void => measureRef.current();
    document.fonts.addEventListener('loadingdone', onFonts);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', onFonts);
    };
  }, [root, roomElement, deferResize]);
  return measureRef;
}
