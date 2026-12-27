export const copyButtonSpec = {
  name: 'copy-button',
  // Around an `IconButton`, or a `Button` with words.
  // The words of all its states lie on each other, so that it keeps its width.
  slots: ['copy-button', 'copy-button-words'],
  axes: {},
  states: ['complete'],
  structural: ['copy-button-words'],
} as const;
