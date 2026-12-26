export const fieldsetSpec = {
  name: 'fieldset',
  slots: [
    'fieldset',
    'fieldset-legend',
    'fieldset-description',
    'fieldset-body',
    'fieldset-error',
    'fieldset-error-text',
  ],
  axes: { layout: ['stacked', 'joined'] },
  states: ['disabled', 'invalid'],
} as const;
