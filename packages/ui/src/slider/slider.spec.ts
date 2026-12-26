export const sliderSpec = {
  name: 'slider',
  slots: [
    'slider',
    'slider-control',
    'slider-track',
    'slider-indicator',
    'slider-thumb',
    'slider-marks',
    'slider-mark',
    'slider-mark-label',
    'slider-value',
  ],
  axes: { orientation: ['horizontal', 'vertical'], size: ['md', 'sm'] },
  states: ['hover', 'active', 'focus', 'disabled', 'invalid', 'dragging'],
  /**
   * `marked` is on a slider with marks. `edge` is on the marks at both ends, and `widest` is the longest value in words: both
   * are only for the layout, which is the same in every design.
   */
  attributes: { marked: [], edge: ['start', 'end'], widest: [] },
  optional: ['edge', 'widest'],
} as const;
