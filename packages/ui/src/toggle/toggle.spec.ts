export const toggleSpec = {
  name: 'toggle',
  slots: ['toggle', 'toggle-icon', 'toggle-label'],
  axes: { variant: ['ghost', 'secondary'], size: ['md', 'xs', 'sm', 'lg'] },
  states: ['hover', 'active', 'focus', 'disabled', 'pressed'],
  /** On a toggle that shows no words: it is as wide as it is high. */
  attributes: { 'icon-only': [] },
} as const;
