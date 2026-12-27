export const timeSeriesChartSpec = {
  name: 'time-series-chart',
  slots: [
    'time-series-area',
    'time-series-bar',
    'time-series-line',
    'time-series-point',
    'time-series-end',
    'time-series-end-shape',
    'time-series-marker',
    'time-series-marker-label',
  ],
  axes: {},
  states: [],
  attributes: {
    // The part whose values still change.
    incomplete: [],
    // Of a bar that no other bar of the stack lies on: only this one has a free end.
    end: [],
    // Below zero its free end is at the bottom.
    negative: [],
    // At which side of the plot it stands. Its words are on the other side.
    edge: ['start', 'end'],
    tone: ['neutral', 'success', 'warning', 'danger'],
  },
  optional: ['end', 'negative', 'edge', 'tone'],
} as const;
