export const hoverCardSpec = {
  name: 'hover-card',
  slots: ['hover-card-positioner', 'hover-card', 'hover-card-body'],
  axes: {},
  states: [],
  // The body scrolls in a small window, and the card does not, or its arrow would be cut off.
  structural: ['hover-card-positioner', 'hover-card-body'],
} as const;
