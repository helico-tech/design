export const filterBarSpec = {
  name: 'filter-bar',
  slots: [
    'filter-bar',
    'filter-bar-chip',
    // The parts of a chip, each a control of its own: what it is about, how it compares, with what, and the cross.
    'filter-bar-field',
    'filter-bar-test',
    'filter-bar-value',
    'filter-bar-remove',
    // What stands behind the chips: the number of results and what the app adds.
    'filter-bar-end',
  ],
  axes: {},
  states: ['hover', 'active', 'focus', 'open', 'invalid'],
} as const;
