export const breadcrumbsSpec = {
  name: 'breadcrumbs',
  slots: [
    'breadcrumbs',
    'breadcrumbs-list',
    'breadcrumbs-item',
    'breadcrumbs-text',
    'breadcrumbs-link',
    'breadcrumbs-back',
    'breadcrumbs-separator',
  ],
  axes: {},
  states: ['hover', 'active', 'focus', 'selected'],
  // No room for the whole path: `structure.css` shows only the item with `data-kept`, the way back. `data-cut` says that
  // even its name has no room, and that is only known after everything else in the row gave way.
  attributes: { collapsed: [], cut: [], kept: [] },
  optional: ['collapsed', 'cut', 'kept'],
  structural: ['breadcrumbs-text'],
} as const;
