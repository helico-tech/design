export const colorFieldSpec = {
  name: 'color-field',
  slots: ['color-field', 'color-field-swatch', 'color-field-error'],
  axes: {},
  // FieldFrame owns the size, appearance and text-input states.
  states: ['open'],
  attributes: { empty: [] },
} as const;
