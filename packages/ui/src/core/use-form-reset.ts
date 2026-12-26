import * as React from 'react';

/**
 * Runs when the form around `element` was reset. The browser only resets its own fields, so a control that keeps its value
 * in React must go back to its default by itself.
 */
export function useFormReset(element: HTMLElement | null, onReset: () => void): void {
  const [, drawAgain] = React.useReducer((count: number) => count + 1, 0);
  const reset = React.useEffectEvent(() => {
    onReset();
    // The browser gave the hidden input its first value. React puts the right one back when it draws, also when the value of
    // the control did not change.
    drawAgain();
  });
  React.useEffect(() => {
    if (!element) return;
    let timer: number | undefined;
    // On the document, because a control can move to another form, and because handlers of the app must be able to stop it.
    const listen = (event: Event): void => {
      if (event.defaultPrevented) return;
      const form = 'form' in element ? element.form : element.closest('form');
      // The browser resets its fields after this event. Before that, it would undo what we do here.
      if (event.target === form) timer = window.setTimeout(reset);
    };
    const { ownerDocument } = element;
    ownerDocument.addEventListener('reset', listen);
    return () => {
      window.clearTimeout(timer);
      ownerDocument.removeEventListener('reset', listen);
    };
  }, [element]);
}
