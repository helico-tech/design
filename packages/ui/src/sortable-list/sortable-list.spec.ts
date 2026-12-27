export const sortableListSpec = {
  name: 'sortable-list',
  slots: ['sortable-list', 'sortable-list-item', 'sortable-list-handle', 'sortable-list-content'],
  axes: { orientation: ['vertical', 'horizontal'] },
  // `target` is the item that the dragged one lands beside, and `edge` says on which side of it.
  states: ['hover', 'focus', 'dragging', 'target', 'disabled'],
  attributes: { edge: ['before', 'after'] },
} as const;
