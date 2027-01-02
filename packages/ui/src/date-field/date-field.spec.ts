export const dateFieldSpec = {
  name: 'date-field',
  // The box is a `FieldFrame`, with its edge, focus, sizes and states.
  slots: [
    'date-field',
    'date-field-parts',
    // The day, the month, the hour: an input of its own, as wide as its text.
    'date-field-part',
    // What stands between two parts, such as a slash.
    'date-field-literal',
    // What is wrong, with an icon. It looks as the error of a field.
    'date-field-message',
  ],
  axes: {},
  states: ['focus'],
  // Which part it is.
  attributes: { unit: ['day', 'month', 'quarter', 'year', 'hour', 'minute', 'period'] },
  optional: ['unit'],
  structural: ['date-field', 'date-field-parts'],
} as const;
