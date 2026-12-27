export const progressSpec = {
  name: 'progress',
  slots: [
    'progress',
    'progress-label',
    'progress-value',
    'progress-track',
    'progress-indicator',
    'progress-ring',
    'progress-ring-rest',
    'progress-ring-value',
  ],
  axes: { shape: ['bar', 'ring'], size: ['md', 'sm', 'lg'] },
  states: ['complete', 'indeterminate'],
  // Base UI says it on every part while a task is under way.
  attributes: { labelled: [], progressing: [] },
  optional: ['labelled', 'progressing'],
} as const;
