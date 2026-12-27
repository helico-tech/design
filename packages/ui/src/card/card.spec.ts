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
    // Last for who listens, and at the top for who looks.
    'card-media',
  ],
  axes: { variant: ['plain', 'raised', 'sunken'], padding: ['md', 'none', 'sm'] },
  states: ['hover', 'active', 'focus', 'selected'],
  attributes: { pressable: [] },
  optional: ['pressable'],
} as const;
