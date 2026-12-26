export const accordionSpec = {
  name: 'accordion',
  // The row and the panel in an item have the slots of `collapsible`, and with them its look.
  slots: ['accordion', 'accordion-item'],
  axes: {},
  states: ['open', 'disabled'],
} as const;
