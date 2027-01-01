export const listSpec = {
  name: 'list',
  slots: [
    'list',
    // Empty room as high as the rows that are not in the page.
    'list-space',
    'list-group',
    'list-group-toggle',
    'list-group-name',
    'list-group-count',
    'list-item',
    'list-item-select',
    'list-item-media',
    'list-item-content',
    'list-item-title',
    'list-item-meta',
    'list-item-description',
    'list-item-actions',
    // Below the last row: more rows, or why they did not come.
    'list-more',
    'list-empty',
  ],
  // How many lines a row has. 1: the description stands behind the title. 3: the description has two lines, as in mail.
  axes: { lines: ['2', '1', '3'] },
  states: ['hover', 'active', 'focus', 'selected', 'open', 'disabled', 'loading', 'empty', 'struck'],
  attributes: {
    // The one that is open beside the list. `selected` is what people chose.
    current: [],
    unread: [],
    tone: ['neutral', 'warning', 'danger'],
    pressable: [],
    // The place of a line among all of them, for the script.
    index: ['*'],
    fill: [],
  },
  optional: ['index', 'fill', 'pressable'],
  structural: ['list-space'],
} as const;
