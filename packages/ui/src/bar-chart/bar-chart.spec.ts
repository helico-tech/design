export const barChartSpec = {
  name: 'bar-chart',
  slots: ['bar-chart-bar', 'bar-chart-value'],
  axes: { orientation: ['vertical', 'horizontal'] },
  states: ['selected'],
  attributes: {
    // Only the last bar of a stack has a free end.
    end: [],
    // Its free end is at the other side.
    negative: [],
  },
  optional: ['end', 'negative'],
} as const;
