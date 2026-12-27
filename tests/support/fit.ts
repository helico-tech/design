/**
 * The words in an element that people cannot read whole: they stand out of it, or something around them cuts them off. With
 * long words and little room this must be an empty list. What stands below a scrolling part is no fault, what stands beside it is.
 */
export function cutWords(root: Element): string[] {
  const outer = root.getBoundingClientRect();
  const found: string[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const { textContent: words, parentElement: parent } = walker.currentNode;
    if (!parent || !words?.trim() || !parent.checkVisibility({ visibilityProperty: true })) continue;
    const range = document.createRange();
    range.selectNodeContents(walker.currentNode);
    const box = range.getBoundingClientRect();
    let isCut = box.left < outer.left - 1 || box.right > outer.right + 1;
    let isHidden = false;
    for (let around: Element | null = parent; around && root.contains(around); around = around.parentElement) {
      const { overflowX, overflowY, clipPath } = getComputedStyle(around);
      // Only for people who hear the page.
      if (clipPath === 'inset(50%)') isHidden = true;
      const edge = around.getBoundingClientRect();
      if (overflowX !== 'visible' && (box.left < edge.left - 1 || box.right > edge.right + 1)) isCut = true;
      if (['clip', 'hidden'].includes(overflowY) && (box.top < edge.top - 1 || box.bottom > edge.bottom + 1))
        isCut = true;
    }
    if (isCut && !isHidden) found.push(words);
  }
  return found;
}
