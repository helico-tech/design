export const inputGroupSpec = {
  name: 'input-group',
  // The box is a `FieldFrame`. The input, and the prefix and suffix of its field, stand right in it beside these.
  slots: ['input-group-addon', 'input-group-text'],
  // `block` has a line of its own, above or below the input.
  axes: { placement: ['inline', 'block'] },
  states: ['disabled'],
} as const;
