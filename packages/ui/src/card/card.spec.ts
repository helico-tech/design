export const cardSpec = {
  name: 'card',
  slots: [
    'card',
    'card-header',
    'card-title',
    'card-link',
    'card-description',
    'card-actions',
    'card-body',
    'card-footer',
  ],
  axes: { variant: ['plain', 'raised', 'sunken'], padding: ['md', 'none', 'sm'] },
  states: ['hover', 'active', 'focus', 'selected'],
  attributes: { pressable: [] },
  optional: ['pressable'],
} as const;
