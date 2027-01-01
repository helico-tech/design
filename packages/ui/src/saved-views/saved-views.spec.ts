export const savedViewsSpec = {
  name: 'saved-views',
  slots: [
    'saved-views',
    'saved-views-list',
    'saved-views-item',
    'saved-views-label',
    'saved-views-count',
    'saved-views-changed',
  ],
  structural: ['saved-views-label'],
  axes: {},
  states: ['hover', 'active', 'focus', 'selected'],
  attributes: {
    // Of the row: it goes on at this end.
    'overflow-start': [],
    'overflow-end': [],
  },
} as const;
