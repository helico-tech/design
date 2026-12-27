export const statSpec = {
  name: 'stat',
  slots: [
    'stat',
    'stat-label',
    'stat-press',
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
  },
  optional: ['direction', 'pressable'],
  structural: ['stat-press'],
} as const;
