export const textAreaSpec = {
  name: 'text-area',
  slots: ['text-area-input', 'text-area-count'],
  axes: {},
  states: [],
  /** On an area that keeps its height. People may drag its corner. */
  attributes: { fixed: [] },
  optional: ['fixed'],
} as const;
