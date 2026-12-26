import * as React from 'react';

const focusable = 'a[href], button, input, select, textarea, [tabindex="0"]';

/**
 * `true` when a scrolling part has nothing in it that can get the focus, such as a long text. It must then be a tab stop
 * itself, or people without a pointer cannot read the end: arrow keys scroll what has the focus.
 */
export function useScrollTabStop(element: HTMLElement | null): boolean {
  const [needed, setNeeded] = React.useState(false);
  React.useLayoutEffect(() => {
    if (!element) return;
    const update = (): void => {
      // WebKit rounds the size of the content up and that of the box down, so one pixel says nothing.
      const scrolls = element.scrollHeight > element.clientHeight + 1 || element.scrollWidth > element.clientWidth + 1;
      setNeeded(scrolls && !element.querySelector(focusable));
    };
    // Before a dialog looks for the first thing to focus.
    update();
    const size = new ResizeObserver(update);
    size.observe(element);
    for (const child of element.children) size.observe(child);
    const content = new MutationObserver((records) => {
      for (const { target, addedNodes } of records) {
        if (target !== element) continue;
        for (const node of addedNodes) if (node instanceof Element) size.observe(node);
      }
      update();
    });
    content.observe(element, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['tabindex', 'href'],
    });
    return () => {
      size.disconnect();
      content.disconnect();
    };
  }, [element]);
  return needed;
}
