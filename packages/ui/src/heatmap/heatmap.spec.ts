export const heatmapSpec = {
  name: 'heatmap',
  slots: [
    'heatmap-cell',
    'heatmap-value',
    'heatmap-cursor',
    'heatmap-scale',
    'heatmap-scale-step',
    'heatmap-scale-label',
  ],
  axes: { scale: ['sequential', 'diverging'] },
  // `empty`: there is no value. It must not look as the lowest one.
  states: ['empty', 'selected'],
  attributes: {
    // From 1. `structure.css` turns it into `--ui-step-fill`, `--ui-step-on-fill` and `--ui-step-part`.
    step: ['1', '2', '3', '4', '5', '6', '7'],
  },
  optional: ['step'],
  everywhere: ['scale'],
} as const;
