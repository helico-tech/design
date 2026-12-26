export const numberFieldSpec = {
  name: 'number-field',
  slots: [
    'number-field',
    'number-field-input',
    'number-field-unit',
    'number-field-scrub',
    'number-field-stepper',
    'number-field-decrease',
    'number-field-increase',
  ],
  axes: { size: ['md', 'xs', 'sm', 'lg'] },
  states: ['hover', 'active', 'disabled', 'dragging', 'indeterminate'],
} as const;
