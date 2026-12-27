export const headingSpec = {
  name: 'heading',
  slots: ['heading', 'heading-anchor'],
  axes: { size: ['md', 'sm', 'lg', 'xl', 'display'] },
  states: ['hover', 'focus'],
} as const;
