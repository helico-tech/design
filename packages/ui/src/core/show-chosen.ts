/** How much of its neighbour stays in view beside the chosen one, so that people see that there is more and can press it. */
const peek = 32;

/** Scrolls a row of tabs or views until the one with `data-selected` is in sight. */
export function showChosen(list: HTMLElement): void {
  const chosen = list.querySelector('[data-selected]');
  if (!chosen) return;
  // Not `scrollIntoView`: that also scrolls the page.
  const box = list.getBoundingClientRect();
  const own = chosen.getBoundingClientRect();
  let hidden = Math.min(0, own.left - peek - box.left) + Math.max(0, own.right + peek - box.right);
  // It has no room for both ends: then the first words.
  if (own.width + 2 * peek > box.width)
    hidden = getComputedStyle(list).direction === 'rtl' ? own.right - box.right : own.left - box.left;
  if (hidden !== 0) list.scrollBy({ left: hidden, behavior: 'instant' });
}
