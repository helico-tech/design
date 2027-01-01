export const saveBarSpec = {
  name: 'save-bar',
  slots: ['save-bar', 'save-bar-actions', 'save-bar-message', 'save-bar-error'],
  axes: { placement: ['bottom', 'top'] },
  states: ['loading', 'complete'],
  attributes: { standalone: [] },
  optional: ['standalone'],
} as const;
