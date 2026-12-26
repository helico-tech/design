export const scrollAreaSpec = {
  name: 'scroll-area',
  slots: ['scroll-area', 'scroll-area-viewport', 'scroll-area-content', 'scroll-area-bar', 'scroll-area-thumb'],
  axes: {},
  states: ['hover', 'active', 'focus'],
  attributes: {
    // Of the bar.
    orientation: ['vertical', 'horizontal'],
    scrolls: ['vertical', 'horizontal', 'both'],
    // From Base UI, on every part: whether it moves, and at which ends there is more. A design may let the content fade.
    scrolling: [],
    hovering: [],
    'has-overflow-x': [],
    'has-overflow-y': [],
    'overflow-x-start': [],
    'overflow-x-end': [],
    'overflow-y-start': [],
    'overflow-y-end': [],
  },
  optional: [
    'scrolls',
    'scrolling',
    'hovering',
    'has-overflow-x',
    'has-overflow-y',
    'overflow-x-start',
    'overflow-x-end',
    'overflow-y-start',
    'overflow-y-end',
  ],
  structural: ['scroll-area-content'],
} as const;
