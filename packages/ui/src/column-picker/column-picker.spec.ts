export const columnPickerSpec = {
  name: 'column-picker',
  slots: ['column-picker', 'column-picker-item', 'column-picker-handle'],
  axes: {},
  states: ['hover', 'dragging', 'target'],
  attributes: { edge: ['before', 'after'] },
} as const;
