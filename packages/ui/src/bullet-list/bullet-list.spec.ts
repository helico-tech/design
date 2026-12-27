export const bulletListSpec = {
  name: 'bullet-list',
  slots: ['bullet-list', 'bullet-list-item', 'bullet-list-marker', 'bullet-list-content'],
  axes: { marker: ['bullet', 'number', 'check'] },
  states: [],
  structural: ['bullet-list-content'],
} as const;
