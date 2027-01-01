import * as React from 'react';

/** Presses a button, an option or an item of a menu once, right after it appears, for a scene that shows what happens next. */
export function PressOnce({ name, children }: { name: string; children: React.ReactNode }): React.ReactNode {
  React.useEffect(() => {
    const press = (): boolean => {
      const button = [...document.querySelectorAll<HTMLElement>('button, [role="menuitem"], [role="option"]')].find(
        (element) => element.textContent === name || element.getAttribute('aria-label') === name,
      );
      button?.click();
      return button !== undefined;
    };
    const observer = new MutationObserver(() => {
      if (press()) observer.disconnect();
    });
    // Nobody can press before the page has been measured and painted.
    const timer = setTimeout(() => {
      if (!press()) observer.observe(document.body, { childList: true, subtree: true });
    }, 100);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [name]);
  return children;
}

/** Presses the first part with this slot with the other button, right after it appears. */
export function PressOther({ slot, children }: { slot: string; children: React.ReactNode }): React.ReactNode {
  React.useEffect(() => {
    const timer = setTimeout(() => {
      const part = document.querySelector(`[data-slot="${slot}"]:not(thead *)`);
      const { left = 0, top = 0 } = part?.getBoundingClientRect() ?? {};
      const place = { bubbles: true, cancelable: true, clientX: left + 40, clientY: top + 20 };
      part?.dispatchEvent(new MouseEvent('contextmenu', place));
    }, 100);
    return () => clearTimeout(timer);
  }, [slot]);
  return children;
}

/** Presses keys in the first part with this slot, for a scene that shows where they go. The focus stays: a page has only one. */
export function KeysOnce({
  slot,
  keys,
  shift = false,
  children,
}: {
  slot: string;
  keys: string;
  shift?: boolean;
  children: React.ReactNode;
}): React.ReactNode {
  React.useEffect(() => {
    // Nobody can press before the page has been measured and painted.
    const timer = setTimeout(() => {
      const part = document.querySelector(`[data-slot='${slot}']`);
      for (const key of keys.split(' ')) {
        part?.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey: shift, bubbles: true }));
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [slot, keys, shift]);
  return children;
}
