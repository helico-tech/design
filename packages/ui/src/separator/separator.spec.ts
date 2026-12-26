export const separatorSpec = {
  name: 'separator',
  slots: ['separator', 'separator-label'],
  axes: { orientation: ['horizontal', 'vertical'] },
  states: [],
  attributes: { labelled: [] },
  optional: ['labelled'],
} as const;
