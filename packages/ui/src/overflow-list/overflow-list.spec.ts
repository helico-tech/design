export const overflowListSpec = {
  name: 'overflow-list',
  slots: [
    'overflow-list',
    'overflow-list-item',
    'overflow-list-content',
    'overflow-list-name',
    'overflow-list-more',
    'overflow-list-count',
    'overflow-list-probe',
    'overflow-list-popup',
  ],
  axes: { from: ['end', 'start'] },
  states: ['open'],
  attributes: { offstage: [] },
  optional: ['offstage'],
  structural: ['overflow-list-name', 'overflow-list-probe'],
} as const;
