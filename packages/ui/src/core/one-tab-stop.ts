import * as React from 'react';

/** The controls in a line. They are tab stops only while the keys are in that line. */
const controls = 'a[href], button, input, select, textarea, [tabindex="0"]';
/** What a tab stop was before it was taken out of the order. */
const taken = new WeakMap<Element, string | null>();

/**
 * Takes the controls in an element out of the order of Tab. In the page and not with props, because they are components of
 * the app. A press still reaches them.
 */
export function takeTabStops(element: Element, except?: Element | null): void {
  for (const control of element.querySelectorAll(controls)) {
    if (control === except || control.getAttribute('tabindex') === '-1') continue;
    taken.set(control, control.getAttribute('tabindex'));
    control.setAttribute('tabindex', '-1');
  }
}

/** Gives them back. What was never a stop stays out. */
export function giveTabStops(element: Element): void {
  for (const control of [element, ...element.querySelectorAll('[tabindex="-1"]')]) {
    const before = taken.get(control);
    if (before === undefined) continue;
    taken.delete(control);
    if (before === null) control.removeAttribute('tabindex');
    else control.setAttribute('tabindex', before);
  }
}

const visibleControls = (element: Element): HTMLElement[] =>
  [...element.querySelectorAll<HTMLElement>('a[href], button, [role="checkbox"]')].filter(
    (control) => !control.matches(':disabled, [aria-hidden="true"]') && control.getClientRects().length > 0,
  );

/**
 * One tab stop for all buttons in a row, such as the names of 24 columns, with the arrow keys, Home and End between them.
 * For a bar of buttons use `Toolbar`.
 */
export function useOneTabStop(
  element: HTMLElement | null,
  direction: 'ltr' | 'rtl',
): Pick<React.DOMAttributes<HTMLElement>, 'onFocus' | 'onKeyDown'> {
  const last = React.useRef<HTMLElement | null>(null);
  React.useLayoutEffect(() => {
    if (!element) return;
    const all = visibleControls(element);
    const stop = last.current && all.includes(last.current) ? last.current : (all[0] ?? null);
    if (stop) giveTabStops(stop);
    takeTabStops(element, stop);
  });
  return {
    onFocus: ({ target }) => {
      if (!element?.contains(target)) return;
      last.current = target;
      giveTabStops(target);
      takeTabStops(element, target);
    },
    onKeyDown: (event) => {
      const { target, key } = event;
      if (event.defaultPrevented || !(target instanceof HTMLElement) || !element?.contains(target)) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const all = visibleControls(element);
      const index = all.indexOf(target);
      const forward = direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      const back = direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
      const next = { [forward]: index + 1, [back]: index - 1, Home: 0, End: all.length - 1 }[key];
      if (index === -1 || next === undefined) return;
      event.preventDefault();
      const control = all[Math.min(all.length - 1, Math.max(0, next))];
      if (!control) return;
      control.focus({ preventScroll: true });
      // Sticky headers are already visible horizontally. Scrolling to them can move the columns behind them.
      if (!control.closest('[data-frozen]')) control.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    },
  };
}
