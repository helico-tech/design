export const comboboxSpec = {
  name: 'combobox',
  // The box is a `FieldFrame`, and the rows are those of `option-list`.
  slots: [
    // The tags and the text.
    'combobox-chips',
    'combobox-input',
    'combobox-clear',
    'combobox-trigger',
    'combobox-chip',
    'combobox-chip-label',
    'combobox-chip-remove',
    'combobox-positioner',
    'combobox-popup',
  ],
  axes: { size: ['md', 'xs', 'sm', 'lg'] },
  states: ['hover', 'active', 'focus', 'disabled', 'open'],
  structural: ['combobox-chips', 'combobox-positioner'],
} as const;
