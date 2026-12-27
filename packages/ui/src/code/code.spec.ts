export const codeSpec = {
  name: 'code',
  slots: ['code', 'code-block', 'code-block-header', 'code-block-title', 'code-block-body', 'code-block-text'],
  axes: {},
  states: ['focus'],
  // Long lines go on under each other in place of scrolling.
  attributes: {
    wrap: [],
    // Of the lines: they go on at this end.
    'overflow-start': [],
    'overflow-end': [],
  },
  optional: ['wrap'],
  structural: ['code-block-text'],
} as const;
