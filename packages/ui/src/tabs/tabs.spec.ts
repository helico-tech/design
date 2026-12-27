export const tabsSpec = {
  name: 'tabs',
  slots: ['tabs', 'tabs-list', 'tab', 'tab-icon', 'tab-label', 'tab-count', 'tabs-indicator', 'tabs-panel'],
  axes: {},
  states: ['hover', 'active', 'focus', 'disabled', 'selected'],
  attributes: {
    // Of the list: there are more tabs at this end. A design may let them fade.
    'overflow-start': [],
    'overflow-end': [],
  },
  optional: ['overflow-start', 'overflow-end'],
  // For a mark that moves. Links have none, so the open tab must also look open without it.
  structural: ['tabs-indicator'],
} as const;
