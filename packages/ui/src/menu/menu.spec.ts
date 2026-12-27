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
    'menu-item-key',
    'menu-item-arrow',
    'menu-separator',
    'menu-group',
    'menu-group-label',
  ],
  axes: { tone: ['neutral', 'danger'] },
  states: ['highlighted', 'disabled', 'checked', 'open'],
  // One for each key, for a design that draws key caps.
  structural: ['menu-item-key'],
} as const;
