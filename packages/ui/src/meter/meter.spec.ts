export const meterSpec = {
  name: 'meter',
  slots: ['meter', 'meter-label', 'meter-value', 'meter-track', 'meter-indicator', 'meter-message'],
  axes: { tone: ['neutral', 'success', 'warning', 'danger'], size: ['md', 'sm'] },
  states: [],
  attributes: { labelled: [] },
  optional: ['labelled'],
} as const;
