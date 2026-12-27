export const tableSpec = {
  name: 'table',
  slots: [
    'table',
    'table-grid',
    'table-head',
    'table-head-cell',
    'table-sort',
    'table-sort-icon',
    'table-body',
    'table-row',
    'table-cell',
    'table-link',
    'table-foot',
    'table-empty',
  ],
  axes: {
    // Of a cell. `structure.css` moves the words, so a design says only what else it does with numbers.
    align: ['start', 'end'],
    // Of a row.
    tone: ['neutral', 'warning', 'danger'],
  },
  states: ['hover', 'active', 'focus', 'selected', 'loading', 'struck', 'open'],
  attributes: {
    'row-height': ['xs', 'sm', 'md', 'lg', 'xl'],
    // Of the whole table: what becomes of it in a narrow place, and whether it scrolls by itself.
    narrow: ['blocks', 'table'],
    fill: [],
    sticky: [],
    // The columns have no room, so it scrolls sideways.
    wide: [],
    // Of a cell.
    'hide-below': ['sm', 'md', 'lg'],
    width: ['fit', 'fill'],
    'row-header': [],
    aside: [],
    label: ['*'],
    // Of the head cell and the cells of the column that sorts.
    sorted: ['ascending', 'descending'],
    // Of a row that people can press.
    pressable: [],
    // Of the row that its menu is about: the state `open`.
    'popup-open': [],
  },
  optional: [
    'row-height',
    'narrow',
    'fill',
    'sticky',
    'wide',
    'hide-below',
    'width',
    'row-header',
    'aside',
    'label',
    'sorted',
    'pressable',
  ],
} as const;
