export const checkboxSpec = {
  name: 'checkbox',
  slots: ['checkbox', 'checkbox-box', 'checkbox-mark', 'checkbox-icon', 'checkbox-label', 'checkbox-description'],
  axes: { size: ['md', 'sm'] },
  states: ['hover', 'active', 'focus', 'disabled', 'invalid', 'readonly', 'checked', 'indeterminate'],
} as const;
