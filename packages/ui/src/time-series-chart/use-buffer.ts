import * as React from 'react';
import type { TimeBuffer, TimeBufferView } from './time-buffer';

const never = (): (() => void) => () => undefined;

/**
 * What is in the buffer, at most once per picture of the screen however fast values come, and not at all while nobody can
 * see the chart. Then a page with many live charts below each other costs only those in view.
 */
export function useBuffer(buffer: TimeBuffer | undefined, element: HTMLElement | null): TimeBufferView | null {
  // With the buffer that it is of: another one has other values, also before the first of them is added.
  const last = React.useRef<{ of: TimeBuffer; view: TimeBufferView } | null>(null);
  const subscribe = React.useMemo(() => {
    if (!buffer) return never;
    return (draw: () => void): (() => void) => {
      let frame = 0;
      let isSeen = true;
      const update = (): void => {
        frame = 0;
        last.current = { of: buffer, view: buffer.snapshot() };
        draw();
      };
      const plan = (): void => {
        // The browser gives no frames to a tab that is hidden.
        if (isSeen && frame === 0) frame = requestAnimationFrame(update);
      };
      const observer = new IntersectionObserver((entries) => {
        isSeen = entries.at(-1)?.isIntersecting ?? true;
        plan();
      });
      if (element) observer.observe(element);
      const stop = buffer.subscribe(plan);
      return () => {
        stop();
        observer.disconnect();
        cancelAnimationFrame(frame);
      };
    };
  }, [buffer, element]);
  return React.useSyncExternalStore(
    subscribe,
    () => {
      if (!buffer) return null;
      if (last.current?.of !== buffer) last.current = { of: buffer, view: buffer.snapshot() };
      return last.current.view;
    },
    () => null,
  );
}
