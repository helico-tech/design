export const iconButtonSpec = {
  name: 'icon-button',
  slots: ['icon-button', 'icon-button-icon'],
  axes: {
    variant: ['ghost', 'secondary', 'primary'],
    tone: ['neutral', 'danger'],
    size: ['md', 'xs', 'sm', 'lg'],
  },
  states: ['hover', 'active', 'focus', 'disabled', 'loading', 'pressed'],
} as const;
