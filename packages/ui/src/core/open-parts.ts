import { flushSync } from 'react-dom';

/**
 * Opens what is closed around an element: a `Collapsible`, an item of an `Accordion`, a tab, a `details`. From the outside
 * in, and the element is in sight right after it.
 */
export function openPartsAround(element: Element): void {
  const closed: Element[] = [];
  for (let part: Element | null = element; part; part = part.parentElement)
    if (part.hasAttribute('hidden') || (part instanceof HTMLDetailsElement && !part.open)) closed.unshift(part);
  for (const part of closed) {
    if (part instanceof HTMLDetailsElement) part.open = true;
    // As the browser does when people search for a word in it. Base UI listens to that.
    else if (part.getAttribute('hidden') === 'until-found')
      flushSync(() => part.dispatchEvent(new Event('beforematch', { bubbles: true })));
    else if (part.id) {
      const button = document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(part.id)}"]`);
      flushSync(() => button?.click());
    }
  }
}
