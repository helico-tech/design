export const compareSliderSpec = {
  name: 'compare-slider',
  slots: ['compare-slider', 'compare-before', 'compare-after', 'compare-control', 'compare-track', 'compare-thumb'],
  axes: { orientation: ['horizontal', 'vertical'] },
  states: ['focus', 'dragging', 'disabled'],
  structural: ['compare-before', 'compare-after', 'compare-control', 'compare-track'],
} as const;
