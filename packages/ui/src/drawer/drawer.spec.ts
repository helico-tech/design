export const drawerSpec = {
  name: 'drawer',
  slots: [
    'drawer-backdrop',
    'drawer-viewport',
    'drawer',
    'drawer-handle',
    'drawer-header',
    'drawer-title',
    'drawer-description',
    'drawer-body',
    'drawer-footer',
  ],
  axes: {
    // Where it is, and not what the app asked for: on a phone every drawer is a sheet at the bottom.
    side: ['end', 'start', 'bottom'],
    size: ['md', 'sm', 'lg'],
  },
  states: [],
  // From Base UI, while a finger pulls it. `structure.css` moves it.
  attributes: { swiping: [] },
  optional: ['swiping'],
  structural: ['drawer-backdrop', 'drawer-viewport'],
} as const;
