export const pieChartSpec = {
  name: 'pie-chart',
  slots: ['pie-chart', 'pie-chart-disc', 'pie-chart-slice', 'pie-chart-center'],
  axes: { shape: ['pie', 'donut'] },
  states: ['selected'],
  structural: ['pie-chart'],
} as const;
