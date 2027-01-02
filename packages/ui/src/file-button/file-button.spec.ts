export const fileButtonSpec = {
  name: 'file-button',
  slots: ['file-button', 'file-button-input'],
  axes: {},
  // The actual trigger uses Button's looks and states.
  states: [],
  structural: ['file-button-input'],
} as const;
