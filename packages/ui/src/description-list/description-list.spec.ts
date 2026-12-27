export const descriptionListSpec = {
  name: 'description-list',
  slots: [
    'description-list',
    'description-list-item',
    'description-list-label',
    'description-list-value',
    'description-list-action',
  ],
  axes: { layout: ['rows', 'stacked', 'columns'], tone: ['neutral', 'warning', 'danger'] },
  states: ['empty', 'struck'],
  structural: ['description-list-action'],
} as const;
