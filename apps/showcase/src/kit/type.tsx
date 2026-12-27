import * as React from 'react';

/** Types in the search field once, right after it appears, for a scene that shows what is found. */
export function TypeOnce({ text, children }: { text: string; children: React.ReactNode }): React.ReactNode {
  React.useEffect(() => {
    const type = (): boolean => {
      const input = document.querySelector<HTMLInputElement>('input[role="combobox"][aria-expanded="true"]');
      if (!input) return false;
      // React only notices a change that goes through the setter of the browser, and Base UI asks how people typed.
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, text);
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
      return true;
    };
    const observer = new MutationObserver(() => {
      if (type()) observer.disconnect();
    });
    // Nobody can type before the page has been measured and painted.
    const timer = setTimeout(() => {
      if (!type()) observer.observe(document.body, { childList: true, subtree: true });
    }, 100);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [text]);
  return children;
}
