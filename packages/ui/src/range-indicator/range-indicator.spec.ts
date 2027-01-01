export const rangeIndicatorSpec = {
  name: 'range-indicator',
  slots: [
    'range-indicator',
    'range-indicator-label',
    'range-indicator-track',
    'range-indicator-band',
    'range-indicator-target',
    'range-indicator-mark',
    'range-indicator-value',
    'range-indicator-flag',
  ],
  axes: {
    size: ['md', 'sm'],
    flag: ['none', 'low', 'high', 'critical'],
  },
  // `empty`: there is no value, so no mark.
  states: ['empty'],
} as const;
