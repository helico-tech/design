export const inspectorSpec = {
  name: 'inspector',
  slots: [
    'inspector',
    'inspector-title',
    'inspector-body',
    'inspector-empty',
    'inspector-section',
    'inspector-property',
    'inspector-mixed',
  ],
  axes: { density: ['compact', 'regular'], columns: ['one', 'two'] },
  states: ['empty'],
  attributes: { mixed: [] },
} as const;
