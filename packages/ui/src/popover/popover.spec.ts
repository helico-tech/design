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
  axes: { size: ['md', 'sm', 'lg'] },
  states: [],
  structural: ['popover-positioner'],
} as const;
