import { type Room, sticksOut } from '../core/room';
import type { ToolbarActions } from './toolbar-context';

const hide = (element: Element, hidden: boolean): boolean => element.toggleAttribute('data-overflow', hidden);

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

const menuOf = (root: HTMLElement): Element | null => root.querySelector(':scope > [data-overflow-menu]');

/** Shows every action again, and no menu. */
export function resetToolbar(root: HTMLElement): void {
  for (const element of root.querySelectorAll('[data-overflow]')) hide(element, false);
  const menu = menuOf(root);
  if (menu) hide(menu, true);
}

/**
 * Hides actions until the others have room, from the end, and returns the ids of the hidden ones. The primary action goes
 * last, and only when the toolbar itself is too narrow for it. Among views the open one goes after the others. Starts from a toolbar after `resetToolbar`.
 *
 * It asks the browser and does not add up widths, so gaps, separators and frames of any design are right.
 */
export function fitToolbar(root: HTMLElement, actions: ToolbarActions, room: Room | null): string[] {
  const menu = menuOf(root);
  if (!menu) return [];
  if (!sticksOut(root) && !room?.crowded()) return [];

  const buttons = [...root.querySelectorAll('[data-action]')].toReversed();
  const actionOf = (button: Element) => actions.get(button.getAttribute('data-action') ?? '');
  const isPrimary = (button: Element): boolean => actionOf(button)?.primary ?? false;
  const isOpen = (button: Element): boolean => Boolean(room?.keepsPressed && actionOf(button)?.pressed);
  const rest = buttons.filter((button) => !isPrimary(button)).toSorted((a, b) => Number(isOpen(a)) - Number(isOpen(b)));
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
