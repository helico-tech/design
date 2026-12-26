export const tooltipSpec = {
  name: 'tooltip',
  slots: ['tooltip-positioner', 'tooltip', 'tooltip-shortcut', 'tooltip-key'],
  axes: {},
  states: [],
  // One for each key, for a design that draws key caps.
  structural: ['tooltip-key'],
} as const;
