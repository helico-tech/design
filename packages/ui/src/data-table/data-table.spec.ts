/** The table itself has the slots of `Table`, so it has its looks. Here is only what a `Table` does not have. */
export const dataTableSpec = {
  name: 'data-table',
  slots: [
    'data-table',
    // Empty room as high as the rows that are not in the page.
    'data-table-space',
    // In the head of a column: the button for its menu, and the edge that people drag.
    'data-table-menu',
    'data-table-resizer',
    // The box of a row, and the one of all rows.
    'data-table-select',
    // Before the name of a row: one step for each level, and the button that opens it.
    'data-table-indent',
    'data-table-toggle',
    // A row above others, with the name of the group and how many are in it.
    'data-table-group',
    'data-table-group-name',
    'data-table-group-count',
    // What a row shows below itself, as wide as the table.
    'data-table-detail',
    // The field in a cell, and why its value was not saved.
    'data-table-editor',
    'data-table-problem',
    // Below the last row: more rows, or why they did not come.
    'data-table-more',
  ],
  // `none` and `grid` are lines between cells. `rows` is what the design does in a `Table`.
  axes: { lines: ['rows', 'grid', 'none'] },
  states: ['hover', 'active', 'focus', 'selected', 'open', 'loading', 'empty', 'dragging', 'target', 'invalid'],
  attributes: {
    // Of a row: the one that is open beside the table. `selected` is what people chose with the boxes.
    current: [],
    // Of a cell and the head of its column: it stays in view. `edge` is the last one of these.
    frozen: ['inner', 'edge'],
    // Of the table: people scrolled sideways, so something lies below the columns that stay.
    shifted: [],
    // Of the head of a column that another one is dragged over: on which side it lands.
    edge: ['before', 'after'],
    // Of a cell that people can change.
    editable: [],
    // The place of a line among all of them, for the script.
    index: ['*'],
    side: ['start', 'end'],
    // As in a `Table`. Its looks know them.
    align: ['start', 'end'],
    aside: [],
    label: ['*'],
    narrow: ['blocks', 'table'],
    'popup-open': [],
    pressable: [],
    'row-header': [],
    'row-height': ['xs', 'sm', 'md', 'lg', 'xl'],
    sorted: ['ascending', 'descending'],
    sticky: [],
    fill: [],
    struck: [],
    tone: ['neutral', 'warning', 'danger'],
    wide: [],
  },
  optional: [
    'shifted',
    'index',
    'side',
    'align',
    'aside',
    'label',
    'narrow',
    'popup-open',
    'pressable',
    'row-header',
    'row-height',
    'sorted',
    'sticky',
    'fill',
    'struck',
    'tone',
    'wide',
  ],
  structural: ['data-table-space'],
} as const;
