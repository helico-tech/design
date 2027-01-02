export const otpFieldSpec = {
  name: 'otp-field',
  // Each box is a `FieldFrame` of the kind `code`, with its edge, focus and states.
  slots: ['otp-field', 'otp-field-input', 'otp-field-separator'],
  axes: { size: ['md', 'xs', 'sm', 'lg'] },
  // Every box has its character.
  states: ['complete'],
} as const;
