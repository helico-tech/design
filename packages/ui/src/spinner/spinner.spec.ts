export const spinnerSpec = {
  name: 'spinner',
  slots: ['spinner', 'spinner-label'],
  axes: { size: ['md', 'sm', 'lg'] },
  states: [],
  attributes: { waiting: [] },
  optional: ['waiting'],
} as const;
