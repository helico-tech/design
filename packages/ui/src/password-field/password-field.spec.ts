export const passwordFieldSpec = {
  name: 'password-field',
  // The box is that of `InputGroup`, with the input of `text-field` in it. The strength is a `Meter`.
  slots: [
    'password-field',
    // It has an icon and a word. A design shows one of them, or both.
    'password-field-toggle',
    'password-field-toggle-icon',
    'password-field-toggle-word',
    'password-field-hint',
    'password-field-rules',
    'password-field-rule',
  ],
  axes: {},
  // `complete`: a rule that the password keeps.
  states: ['hover', 'active', 'focus', 'disabled', 'complete'],
} as const;
