export const menuSpec = {
  name: 'menu',
  slots: [
    'menu-positioner',
    'menu',
    'menu-item',
    'menu-item-indicator',
    'menu-item-icon',
    'menu-item-label',
    'menu-item-shortcut',
    'menu-separator',
    'menu-group',
    'menu-group-label',
  ],
  axes: { tone: ['neutral', 'danger'] },
  states: ['highlighted', 'disabled', 'checked'],
} as const;
