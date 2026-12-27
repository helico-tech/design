export const barListSpec = {
  name: 'bar-list',
  slots: [
    'bar-list',
    'bar-list-rows',
    'bar-list-item',
    'bar-list-bar',
    'bar-list-label',
    'bar-list-link',
    'bar-list-value',
    'bar-list-actions',
    'bar-list-more',
  ],
  axes: {},
  states: ['hover', 'focus', 'selected'],
  attributes: { color: ['*'], pressable: [] },
  optional: ['color', 'pressable'],
  structural: ['bar-list-more'],
} as const;
