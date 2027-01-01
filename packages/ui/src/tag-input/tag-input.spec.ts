export const tagInputSpec = {
  name: 'tag-input',
  // The box is a `FieldFrame`, and the tags and the popup are those of `combobox`. On a `combobox-chip` there is
  // `data-invalid` when its text is wrong, and `data-marked` when the next Backspace takes it away.
  slots: ['tag-input', 'tag-input-message'],
  axes: {},
  states: ['invalid'],
  attributes: { marked: [] },
} as const;
