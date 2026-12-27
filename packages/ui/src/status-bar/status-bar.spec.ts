export const statusBarSpec = {
  name: 'status-bar',
  slots: ['status-bar', 'status-bar-start', 'status-bar-end', 'status-bar-item', 'status-bar-icon'],
  axes: {},
  states: ['hover', 'active', 'focus', 'disabled'],
  attributes: {
    // An item that does something. The others are only facts.
    pressable: [],
    tone: ['neutral', 'warning', 'danger'],
  },
} as const;
