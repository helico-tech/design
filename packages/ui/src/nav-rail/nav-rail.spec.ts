export const navRailSpec = {
  name: 'nav-rail',
  slots: [
    'nav-rail',
    'nav-rail-list',
    'nav-rail-item',
    'nav-rail-icon',
    'nav-rail-label',
    'nav-rail-count',
    'nav-rail-more',
  ],
  axes: { side: ['start', 'end', 'bottom'] },
  states: ['hover', 'active', 'focus', 'selected'],
} as const;
