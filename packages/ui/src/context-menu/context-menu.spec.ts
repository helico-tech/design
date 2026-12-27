export const contextMenuSpec = {
  name: 'context-menu',
  // The menu itself has the slots of `Menu`.
  slots: ['context-menu'],
  axes: {},
  // Open: which part of the page the menu is about.
  states: ['open'],
} as const;
