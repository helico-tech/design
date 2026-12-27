export const selectSpec = {
  name: 'select',
  slots: [
    'select-trigger',
    'select-value',
    'select-icon',
    'select-positioner',
    'select-popup',
    'select-list',
    'select-group',
    'select-group-label',
    'select-item',
    'select-item-indicator',
    'select-item-icon',
    'select-item-text',
    'select-item-description',
    'select-scroll-arrow',
  ],
  axes: {
    appearance: ['form', 'cell', 'chip', 'plain'],
    size: ['md', 'xs', 'sm', 'lg'],
  },
  states: ['hover', 'active', 'focus', 'open', 'disabled', 'invalid', 'readonly', 'highlighted', 'selected'],
} as const;
