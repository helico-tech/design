export const toggleGroupSpec = {
  name: 'toggle-group',
  slots: ['toggle-group'],
  axes: { variant: ['ghost', 'secondary'], size: ['md', 'xs', 'sm', 'lg'] },
  states: ['disabled'],
} as const;
