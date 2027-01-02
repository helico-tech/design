export const popoverSpec = {
  name: 'popover',
  slots: [
    'popover-positioner',
    'popover',
    'popover-header',
    'popover-title',
    'popover-description',
    'popover-body',
    'popover-footer',
  ],
  axes: {
    // `fit` is as wide as what is in it, for what has a width of its own, such as a calendar.
    size: ['md', 'sm', 'lg', 'fit'],
  },
  states: [],
  structural: ['popover-positioner'],
} as const;
