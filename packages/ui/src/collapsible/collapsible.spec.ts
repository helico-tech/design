export const collapsibleSpec = {
  name: 'collapsible',
  slots: [
    'collapsible',
    'collapsible-header',
    'collapsible-trigger',
    'collapsible-icon',
    'collapsible-title',
    'collapsible-meta',
    'collapsible-actions',
    'collapsible-panel',
    'collapsible-content',
  ],
  axes: {},
  states: ['hover', 'active', 'focus', 'disabled', 'open'],
  structural: ['collapsible-actions', 'collapsible-panel'],
} as const;
