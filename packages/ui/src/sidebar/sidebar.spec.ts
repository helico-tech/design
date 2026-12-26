export const sidebarSpec = {
  name: 'sidebar',
  slots: [
    'sidebar',
    'sidebar-section',
    'sidebar-section-label',
    'sidebar-section-toggle',
    'sidebar-list',
    'sidebar-item',
    'sidebar-item-icon',
    'sidebar-item-label',
    'sidebar-item-badge',
  ],
  axes: { tone: ['neutral', 'warning', 'danger'] },
  states: ['hover', 'active', 'focus', 'disabled', 'selected', 'struck'],
  attributes: { rail: [] },
} as const;
