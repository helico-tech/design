import type { ToolbarActions, ToolbarRoom } from './toolbar-context';

const hide = (element: Element, hidden: boolean): boolean => element.toggleAttribute('data-overflow', hidden);

/** Whether the children stick out of the toolbar. By their boxes, because rings and pointer targets may stick out. */
function sticksOut(root: HTMLElement): boolean {
  const boxes = [...root.children].map((child) => child.getBoundingClientRect()).filter(({ width }) => width > 0);
  const start = Math.min(...boxes.map(({ left }) => left));
  const end = Math.max(...boxes.map(({ right }) => right));
  // Browsers round to parts of a pixel.
  return end - start > root.getBoundingClientRect().width + 0.5;
}

/** Without its actions a group is an empty frame, and a separator separates nothing. */
function tidy(root: HTMLElement, menu: Element): void {
  let between: Element | null = null;
  let started = false;
  for (const child of root.children) {
    if (child === menu) continue;
    if (child.getAttribute('data-slot') === 'toolbar-separator') {
      hide(child, true);
      if (started) between ??= child;
      continue;
    }
    if (child.getAttribute('data-slot') === 'toolbar-group') {
      hide(child, child.querySelector(':scope > :not([data-overflow])') === null);
    }
    if (child.hasAttribute('data-overflow')) continue;
    if (between) hide(between, false);
    between = null;
    started = true;
  }
}

/**
 * Hides actions until the others have room, from the end, and returns the ids of the hidden ones. The primary action goes
 * last, and only when the toolbar itself is too narrow for it.
 *
 * It asks the browser and does not add up widths, so gaps, separators and frames of any design are right.
 */
export function fitToolbar(root: HTMLElement, actions: ToolbarActions, room: ToolbarRoom | null): string[] {
  const menu = root.querySelector(':scope > [data-overflow-menu]');
  if (!menu) return [];
  for (const element of root.querySelectorAll('[data-overflow]')) hide(element, false);
  hide(menu, true);
  if (!sticksOut(root) && !room?.crowded()) return [];

  const buttons = [...root.querySelectorAll('[data-action]')].toReversed();
  const isPrimary = (button: Element): boolean =>
    actions.get(button.getAttribute('data-action') ?? '')?.primary ?? false;
  const rest = buttons.filter((button) => !isPrimary(button));
  const hidden = new Set<string>();
  hide(menu, rest.length === 0);
  for (const button of [...rest, ...buttons.filter(isPrimary)]) {
    const full = sticksOut(root) || (!isPrimary(button) && (room?.crowded() ?? false));
    if (hidden.size > 0 && !full) break;
    if (isPrimary(button) && !full) break;
    hide(menu, false);
    hide(button, true);
    hidden.add(button.getAttribute('data-action') ?? '');
    tidy(root, menu);
  }
  return buttons
    .map((button) => button.getAttribute('data-action') ?? '')
    .filter((id) => hidden.has(id))
    .toReversed();
}
