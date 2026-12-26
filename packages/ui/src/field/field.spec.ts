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
  attributes: {
    appearance: ['form', 'cell', 'chip', 'plain'],
    control: ['text', 'button', 'checkbox', 'group', 'switch'],
  },
  optional: ['control'],
} as const;
