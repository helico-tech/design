import type * as React from 'react';

/** What does something itself, also when it is no control of the browser. A click on it is not a click on the line. */
const controls = 'a, button, input, select, textarea, label, summary, [tabindex], [contenteditable]';

/** Whether people pressed a line of a list or a table, beside its link and its controls. */
export function isPressOn(line: Element, { target, defaultPrevented }: React.MouseEvent): boolean {
  // Popups are elsewhere in the page, and React still sends their clicks here.
  if (defaultPrevented || !(target instanceof Element) || !line.contains(target)) return false;
  const control = target.closest(controls);
  // The line and its cells can take the focus. They are no controls.
  const isPlace = control === line || control?.parentElement === line;
  // Around the list there can also be one, such as a dialog or the panel of a tab.
  if (!isPlace && line.contains(control)) return false;
  // People also select text, to copy it.
  const selection = document.getSelection();
  return !(selection?.isCollapsed === false && selection.containsNode(line, true));
}
