export const textFieldSpec = {
  name: 'text-field',
  slots: ['text-field', 'text-field-prefix', 'text-field-input', 'text-field-suffix', 'text-field-clear'],
  axes: {
    appearance: ['form', 'cell', 'chip'],
    kind: ['text', 'search'],
    size: ['md', 'xs', 'sm', 'lg'],
  },
  states: ['focus', 'disabled', 'invalid', 'readonly'],
} as const;
