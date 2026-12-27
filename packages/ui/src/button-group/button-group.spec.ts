export const buttonGroupSpec = {
  name: 'button-group',
  slots: ['button-group', 'button-group-text'],
  axes: { orientation: ['horizontal', 'vertical'] },
  states: [],
  // The buttons share their edges. Without it they stand apart with a small space.
  attributes: { attached: [] },
} as const;
