import * as React from 'react';

/** A list that is not open by then does not come: the app holds it closed, or the press became something else. */
const longest = 500;

const hasFocus = (list: HTMLElement | null): boolean => list?.contains(document.activeElement) ?? false;

/**
 * Keys that people press right after they open a list. The list opens a frame after the mouse goes down, and gets the focus
 * later still. Until then the keys would go to its button, and "down" and Enter would choose the wrong one. They wait for the
 * list. Call `start` when something begins to open it, with the button that the mouse is on, and put `list` on the popup.
 */
export function useEarlyKeys<List extends HTMLElement>(): {
  list: React.RefObject<List | null>;
  start: (button?: Element) => void;
} {
  const list = React.useRef<List>(null);
  const stop = React.useRef<(() => void) | undefined>(undefined);
  React.useEffect(() => () => stop.current?.(), []);

  const [start] = React.useState(() => (button?: Element): void => {
    if (stop.current) return;
    const before = document.activeElement;
    const waiting: KeyboardEvent[] = [];
    const sent = new WeakSet<Event>();
    let next: ReturnType<typeof setTimeout> | undefined;

    /** People went on to something else, for instance after a drag that began on the button: the keys are for that. */
    const isElsewhere = (): boolean => {
      const now = document.activeElement;
      return now !== before && now !== document.body && !button?.contains(now) && !hasFocus(list.current);
    };
    /** What waits was for the list, also when something else has the focus by now. The next key is for that. */
    const letGo = (): void => {
      for (const key of waiting.splice(0)) send(key, sent, list.current ?? undefined);
      stop.current?.();
    };

    const hold = (event: KeyboardEvent): void => {
      if (sent.has(event) || event.isComposing || event.key === 'Tab') return;
      const isShortcut = event.ctrlKey || event.metaKey || event.altKey;
      if (isElsewhere() || (isShortcut && waiting.length > 0) || (waiting.length === 0 && hasFocus(list.current))) {
        letGo();
        return;
      }
      if (isShortcut) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      waiting.push(event);
    };
    /** One after the other, because each key is for the line that has the focus after the one before. */
    const giveBack = (): void => {
      const key = waiting.shift();
      if (key) send(key, sent);
      if (waiting.length > 0) next = setTimeout(giveBack);
      else stop.current?.();
    };
    const onFocus = (): void => {
      if (!hasFocus(list.current)) return;
      window.removeEventListener('focusin', onFocus);
      clearTimeout(next);
      next = setTimeout(giveBack);
    };

    window.addEventListener('keydown', hold, true);
    window.addEventListener('focusin', onFocus);
    next = setTimeout(giveBack, longest);
    stop.current = () => {
      clearTimeout(next);
      window.removeEventListener('keydown', hold, true);
      window.removeEventListener('focusin', onFocus);
      stop.current = undefined;
    };
  });
  return { list, start };
}

/** For the button of a list: the mouse goes down on it while the list is closed. */
export const isOpeningPress = ({ button, currentTarget }: React.MouseEvent): boolean =>
  button === 0 && currentTarget.ariaExpanded !== 'true' && !currentTarget.matches(':disabled, [aria-disabled="true"]');

function send(
  { key, code, shiftKey, repeat }: KeyboardEvent,
  sent: WeakSet<Event>,
  target: Element = document.activeElement ?? document.body,
): void {
  const event = new KeyboardEvent('keydown', { key, code, shiftKey, repeat, bubbles: true, cancelable: true });
  sent.add(event);
  // The browser does not press a link or a button for an event of a script.
  if (target.dispatchEvent(event) && key === 'Enter' && target.matches('a[href], button'))
    (target as HTMLElement).click();
}
