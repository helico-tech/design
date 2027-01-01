export const facetListSpec = {
  name: 'facet-list',
  slots: [
    'facet-list',
    'facet-list-group',
    'facet-list-title',
    'facet-list-values',
    'facet-list-value',
    'facet-list-label',
    'facet-list-count',
    // How large this value is beside the largest one of its group.
    'facet-list-bar',
    'facet-list-exclude',
    'facet-list-empty',
  ],
  axes: {},
  states: ['hover', 'focus', 'selected', 'struck', 'loading', 'disabled'],
} as const;
