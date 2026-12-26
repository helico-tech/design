export const toolbarSpec = {
  name: 'toolbar',
  slots: ['toolbar', 'toolbar-group', 'toolbar-separator'],
  axes: { display: ['icon', 'primaryLabel', 'label'] },
  states: [],
  // `structure.css` hides what has `data-overflow`: it does not fit and is in the menu "More".
  attributes: { pressed: [], overflow: [], 'overflow-menu': [], action: ['*'] },
  optional: ['overflow', 'overflow-menu', 'action'],
} as const;
