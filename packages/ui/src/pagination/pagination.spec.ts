export const paginationSpec = {
  name: 'pagination',
  slots: [
    'pagination',
    'pagination-list',
    'pagination-page',
    'pagination-gap',
    'pagination-summary',
    'pagination-step',
  ],
  axes: {},
  states: ['hover', 'active', 'focus', 'disabled', 'selected'],
  attributes: {
    // Of the step.
    direction: ['previous', 'next'],
    // No room for the numbers: "Page 3 of 12" stands between the steps.
    collapsed: [],
    // Goes away when there is no room.
    number: [],
  },
  optional: ['direction', 'collapsed', 'number'],
  structural: ['pagination-list'],
} as const;
