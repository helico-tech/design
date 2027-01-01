export const autocompleteSpec = {
  name: 'autocomplete',
  // The box is a `FieldFrame`, the popup is that of `combobox`, and the rows are those of `option-list`.
  slots: ['autocomplete-input', 'autocomplete-spinner'],
  axes: {},
  states: [],
  // On the popup, as in a `combobox`, which has the rules for it.
  attributes: { size: ['md', 'xs', 'sm', 'lg'] },
  optional: ['size'],
} as const;
