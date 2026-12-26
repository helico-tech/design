export const breadcrumbsSpec = {
  name: 'breadcrumbs',
  slots: [
    'breadcrumbs',
    'breadcrumbs-list',
    'breadcrumbs-item',
    'breadcrumbs-text',
    'breadcrumbs-link',
    'breadcrumbs-separator',
  ],
  axes: {},
  states: ['hover', 'active', 'focus', 'selected'],
  structural: ['breadcrumbs-text'],
} as const;
