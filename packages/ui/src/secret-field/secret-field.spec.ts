export const secretFieldSpec = {
  name: 'secret-field',
  // The box is that of `InputGroup`, with the input of `text-field` and `IconButton`s in it.
  slots: ['secret-field', 'secret-field-error'],
  axes: {},
  states: [],
  // People see the secret itself, and not the dots.
  attributes: { revealed: [] },
  optional: ['revealed'],
} as const;
