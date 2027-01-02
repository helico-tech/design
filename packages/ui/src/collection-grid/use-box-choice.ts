import * as React from 'react';
import { type IdSet, hasId, isSameSet, nothing, withIds } from '../core/id-set';

/** In pixels of the content, so it goes along when people scroll. */
export interface DrawnBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface BoxChoiceOptions {
  root: HTMLElement | null;
  enabled: boolean;
  value: IdSet;
  onChange: (value: IdSet) => void;
  /** The keys of what the box touches, also of what is not in the page, from first to last. */
  hitsOf: (box: DrawnBox) => readonly string[];
  /** The last one that came in the box. The keys go on there. */
  onEnd: (key: string) => void;
}

interface Press {
  pointerId: number;
  /** In the window. */
  x: number;
  y: number;
  /** In the content. */
  left: number;
  top: number;
  /** What was chosen before. Escape gives it back. */
  before: IdSet;
  adds: 'all' | 'others' | null;
}

/** Here a press and a move belong to what is in the item. */
const controls = 'a, button, input, select, textarea, label, [contenteditable], [role="checkbox"], [draggable="true"]';
/** A hand shakes a little when it presses. */
const slack = 4;
/** So near to the edge it scrolls, in pixels, and so far per second at most. */
const edge = 32;
const pace = 1400;

const pointIn = (root: HTMLElement, x: number, y: number): { left: number; top: number } => {
  const place = root.getBoundingClientRect();
  return {
    left: Math.min(root.clientWidth, Math.max(0, x - place.left - root.clientLeft)),
    top: Math.min(root.scrollHeight, Math.max(0, y - place.top - root.clientTop + root.scrollTop)),
  };
};

/**
 * A box that people draw with a mouse or a pen: what it touches is chosen. With Shift it comes to what was chosen, with Ctrl
 * or Command it changes each of them. It is never the only way: the keys and presses do the same, and a finger scrolls.
 */
export function useBoxChoice(options: BoxChoiceOptions): {
  isDrawing: boolean;
  box: React.RefObject<HTMLDivElement | null>;
  handlers: Pick<React.DOMAttributes<HTMLElement>, 'onClickCapture' | 'onDragStart' | 'onPointerDown'>;
} {
  const { root, enabled, value, onChange, hitsOf, onEnd } = options;
  const box = React.useRef<HTMLDivElement>(null);
  const [press, setPress] = React.useState<Press | null>(null);
  const [isDrawing, setDrawing] = React.useState(false);
  const pointer = React.useRef({ x: 0, y: 0 });
  /** The press that ends a box is no press on what is under it. */
  const wasDrawing = React.useRef(false);
  const hits = React.useRef<readonly string[]>([]);

  const draw = React.useEffectEvent((from: Press): void => {
    if (!root) return;
    const to = pointIn(root, pointer.current.x, pointer.current.y);
    const drawn = {
      left: Math.min(from.left, to.left),
      top: Math.min(from.top, to.top),
      right: Math.max(from.left, to.left),
      bottom: Math.max(from.top, to.top),
    };
    if (box.current)
      Object.assign(box.current.style, {
        left: `${drawn.left}px`,
        top: `${drawn.top}px`,
        width: `${drawn.right - drawn.left}px`,
        height: `${drawn.bottom - drawn.top}px`,
      });
    hits.current = hitsOf(drawn);
    let next = withIds(from.adds ? from.before : nothing, hits.current, true);
    if (from.adds === 'others')
      next = withIds(
        next,
        hits.current.filter((key) => hasId(from.before, key)),
        false,
      );
    if (!isSameSet(next, value)) onChange(next);
  });
  const giveBack = React.useEffectEvent((before: IdSet): void => {
    if (!isSameSet(before, value)) onChange(before);
  });
  const end = React.useEffectEvent((from: Press): void => {
    const last = pointer.current.y < from.y ? hits.current[0] : hits.current.at(-1);
    if (last !== undefined) onEnd(last);
  });

  React.useEffect(() => {
    if (!press || !root) return;
    let drawing = false;
    let frame = 0;
    let time = performance.now();
    const step = (now: number): void => {
      const seconds = Math.min(0.05, (now - time) / 1000);
      time = now;
      const { top, bottom } = root.getBoundingClientRect();
      const { y } = pointer.current;
      // Only towards the edge: a box can start near it.
      const over = y < press.y ? Math.min(0, y - top - edge) : Math.max(0, y - bottom + edge);
      if (over !== 0)
        root.scrollBy({ top: Math.sign(over) * Math.ceil(Math.min(1, Math.abs(over) / 64) * pace * seconds) });
      draw(press);
      frame = requestAnimationFrame(step);
    };
    const stop = (): void => {
      cancelAnimationFrame(frame);
      setPress(null);
      setDrawing(false);
      // The click comes right after this, and maybe none.
      setTimeout(() => {
        wasDrawing.current = false;
      });
    };
    const onMove = (event: PointerEvent): void => {
      if (event.pointerId !== press.pointerId) return;
      pointer.current = { x: event.clientX, y: event.clientY };
      if (drawing || Math.hypot(event.clientX - press.x, event.clientY - press.y) < slack) return;
      drawing = true;
      wasDrawing.current = true;
      // What is under it shows no hover, and the window may be left.
      root.setPointerCapture(press.pointerId);
      setDrawing(true);
      frame = requestAnimationFrame(step);
    };
    /** Nothing was chosen. It waits until people let go, and then that is no press either. */
    const giveUp = (): void => {
      window.removeEventListener('pointermove', onMove);
      if (!drawing) return;
      drawing = false;
      giveBack(press.before);
      cancelAnimationFrame(frame);
      setDrawing(false);
    };
    const onUp = (event: PointerEvent): void => {
      if (event.pointerId !== press.pointerId) return;
      if (drawing) {
        draw(press);
        end(press);
        drawing = false;
      }
      stop();
    };
    const onCancel = (event: PointerEvent): void => {
      if (event.pointerId !== press.pointerId) return;
      giveUp();
      // After a cancel nothing else comes. After a lost capture, people can still let go.
      if (event.type === 'pointercancel') stop();
    };
    const onKey = (event: KeyboardEvent): void => {
      if (!drawing || event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      giveUp();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('lostpointercapture', onCancel);
    window.addEventListener('blur', giveUp);
    window.addEventListener('keydown', onKey, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('lostpointercapture', onCancel);
      window.removeEventListener('blur', giveUp);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [press, root]);

  return {
    isDrawing,
    box,
    handlers: {
      onPointerDown: (event) => {
        const { target, clientX: x, clientY: y } = event;
        wasDrawing.current = false;
        if (!enabled || !root || !event.isPrimary || event.button !== 0 || event.pointerType === 'touch') return;
        if (!(target instanceof Element) || !root.contains(target) || target.closest(controls)) return;
        // The bar at the side belongs to the element too.
        const across = x - root.getBoundingClientRect().left - root.clientLeft;
        if (across < 0 || across >= root.clientWidth) return;
        pointer.current = { x, y };
        hits.current = [];
        setPress({
          pointerId: event.pointerId,
          x,
          y,
          ...pointIn(root, x, y),
          before: value,
          adds: event.shiftKey ? 'all' : event.ctrlKey || event.metaKey ? 'others' : null,
        });
      },
      onClickCapture: (event) => {
        // 0 is a press with the keys. People can have let go where nobody heard it.
        if (!wasDrawing.current || event.detail === 0) return;
        wasDrawing.current = false;
        event.preventDefault();
        event.stopPropagation();
      },
      // The browser would drag the picture in an item away.
      onDragStart: (event) => {
        if (press && !(event.target instanceof Element && event.target.closest('[draggable="true"]')))
          event.preventDefault();
      },
    },
  };
}
