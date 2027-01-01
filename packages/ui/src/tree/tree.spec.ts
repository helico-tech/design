export const treeSpec = {
  name: 'tree',
  slots: [
    'tree',
    // Empty room as high as the rows that are not in the page.
    'tree-space',
    'tree-item',
    // One for each level above it. A design can draw a line in it.
    'tree-indent',
    'tree-toggle',
    'tree-icon',
    'tree-title',
    // One place for the three that follow: the actions come where the count was, and take no room from the name.
    'tree-end',
    'tree-meta',
    'tree-actions',
    'tree-handle',
    // Why the children did not come, and the button that asks again.
    'tree-problem',
    'tree-empty',
  ],
  // `nav` stands in a sidebar and is about where people are. `plain` is content, such as files.
  axes: { variant: ['plain', 'nav'] },
  states: ['hover', 'active', 'focus', 'selected', 'open', 'dragging', 'target', 'disabled', 'loading', 'empty'],
  attributes: {
    // Where the dragged one lands. `inside` is in this branch.
    edge: ['before', 'after', 'inside'],
    current: [],
    pressable: [],
    // The place of a line among all of them, for the script.
    index: ['*'],
    fill: [],
  },
  optional: ['index', 'fill', 'pressable'],
  structural: ['tree-space', 'tree-end'],
} as const;
