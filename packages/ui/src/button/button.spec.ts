export const buttonSpec = {
  name: 'button',
  slots: ['button', 'button-icon', 'button-label', 'button-spinner'],
  axes: {
    variant: ['secondary', 'primary', 'ghost'],
    tone: ['neutral', 'danger'],
    size: ['md', 'xs', 'sm', 'lg'],
  },
  states: ['hover', 'active', 'focus', 'disabled', 'loading'],
} as const;
