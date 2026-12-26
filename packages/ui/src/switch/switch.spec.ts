export const switchSpec = {
  name: 'switch',
  slots: ['switch', 'switch-track', 'switch-thumb', 'switch-label', 'switch-description'],
  axes: { size: ['md', 'sm'] },
  states: ['hover', 'active', 'focus', 'disabled', 'invalid', 'readonly', 'checked'],
} as const;
