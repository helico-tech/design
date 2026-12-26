export const fieldSpec = {
  name: 'field',
  slots: [
    'field',
    'field-label',
    'field-required',
    'field-control',
    'field-description',
    'field-error',
    'field-error-text',
  ],
  axes: { orientation: ['vertical', 'horizontal'] },
  states: ['disabled', 'invalid'],
} as const;
