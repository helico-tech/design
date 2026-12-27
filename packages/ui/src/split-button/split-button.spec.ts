export const splitButtonSpec = {
  name: 'split-button',
  // The halves are a `Button` and an `IconButton`, and the menu is a `Menu`.
  slots: ['split-button'],
  axes: { variant: ['secondary', 'primary'] },
  // Open is on the half with the menu: `[data-slot='split-button'] > [data-popup-open]`.
  states: ['open'],
  attributes: { tone: ['neutral', 'danger'] },
  optional: ['tone'],
} as const;
