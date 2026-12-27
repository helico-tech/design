export const histogramSpec = {
  name: 'histogram',
  slots: ['histogram-bar'],
  axes: {},
  // `selected`: in the part that people have chosen.
  states: ['selected'],
  attributes: { end: [] },
  optional: ['end'],
} as const;
