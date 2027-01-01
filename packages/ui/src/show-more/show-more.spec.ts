export const showMoreSpec = {
  name: 'show-more',
  slots: [
    'show-more',
    'show-more-preview',
    'show-more-measure',
    'show-more-trigger',
    'show-more-expand',
    'show-more-collapse',
    'show-more-panel',
    'show-more-content',
  ],
  axes: { unit: ['height', 'lines', 'items'] },
  states: ['open'],
  structural: ['show-more-measure'],
} as const;
