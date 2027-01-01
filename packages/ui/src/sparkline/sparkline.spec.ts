export const sparklineSpec = {
  name: 'sparkline',
  slots: ['sparkline', 'sparkline-line', 'sparkline-area', 'sparkline-bar', 'sparkline-end'],
  axes: { type: ['line', 'area', 'bar'] },
  states: [],
  attributes: {
    color: ['*'],
    // The last value still changes.
    incomplete: [],
  },
  optional: ['color'],
} as const;
