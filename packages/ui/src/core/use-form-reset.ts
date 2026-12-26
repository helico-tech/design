import * as React from 'react';

/**
 * Runs when the form around `element` was reset. The browser only resets its own fields, so a control that keeps its value
 * in React must go back to its default by itself.
 */
export function useFormReset(element: HTMLElement | null, onReset: () => void): void {
  const reset = React.useEffectEvent(onReset);
  React.useEffect(() => {
    if (!element) return;
    // On the document, because a control can move to another form, and because handlers of the app must be able to stop it.
    const listen = (event: Event): void => {
      if (event.defaultPrevented) return;
      const form = 'form' in element ? element.form : element.closest('form');
      if (event.target === form) reset();
    };
    const { ownerDocument } = element;
    ownerDocument.addEventListener('reset', listen);
    return () => ownerDocument.removeEventListener('reset', listen);
  }, [element]);
}
