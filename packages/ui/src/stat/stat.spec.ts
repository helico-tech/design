export const statSpec = {
  name: 'stat',
  slots: [
    'stat',
    'stat-label',
    'stat-press',
    'stat-body',
    'stat-value',
    'stat-change',
    'stat-change-icon',
    'stat-period',
    'stat-trend',
    'stat-group',
  ],
  axes: {
    size: ['md', 'sm', 'lg'],
    // Of the change: whether it is good news. Up is not always good.
    tone: ['neutral', 'success', 'danger'],
  },
  states: ['hover', 'active', 'focus', 'selected', 'loading'],
  attributes: {
    direction: ['flat', 'up', 'down'],
    pressable: [],
    // The value has no room for all its digits.
    short: [],
  },
  optional: ['direction', 'pressable', 'short'],
  structural: ['stat-press', 'stat-body'],
} as const;
