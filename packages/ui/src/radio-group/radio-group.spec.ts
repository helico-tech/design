export const radioGroupSpec = {
  name: 'radio-group',
  slots: [
    'radio-group',
    'radio-option',
    'radio-dot',
    'radio-mark',
    'radio-option-icon',
    'radio-option-label',
    'radio-option-description',
  ],
  axes: { appearance: ['list', 'card'], orientation: ['vertical', 'horizontal'], size: ['md', 'sm'] },
  states: ['hover', 'active', 'focus', 'disabled', 'invalid', 'readonly', 'checked'],
} as const;
