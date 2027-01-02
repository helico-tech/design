/** The scrollport a normal-flow element moves in. */
export function scrollParent(element: HTMLElement): Element | null {
  let parent = element.parentElement;
  while (parent && parent !== element.ownerDocument.body) {
    if (/auto|scroll|overlay/.test(getComputedStyle(parent).overflowY)) return parent;
    parent = parent.parentElement;
  }
  return element.ownerDocument.scrollingElement;
}
