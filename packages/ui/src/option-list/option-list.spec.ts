export const optionListSpec = {
  name: 'option-list',
  // The rows that people search in. `Combobox` and `CommandPalette` have the same ones.
  slots: [
    'option-list',
    'option-group',
    'option-group-label',
    'option',
    'option-indicator',
    'option-icon',
    'option-text',
    'option-label',
    'option-description',
    'option-end',
    'option-key',
    'option-status',
    'option-list-more',
  ],
  axes: {},
  states: ['highlighted', 'disabled', 'selected', 'loading'],
  // Of the status: nothing was found, or the server gave an error.
  attributes: { failed: [] },
  optional: ['failed'],
  structural: ['option-text', 'option-key', 'option-list-more'],
} as const;
