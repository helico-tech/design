export const errorSummarySpec = {
  name: 'error-summary',
  // The box, its icon and its title are a `Banner`, and what people press is a `Link`.
  slots: ['error-summary', 'error-summary-list', 'error-summary-item', 'error-summary-icon'],
  axes: {},
  // `complete`: an answer that is right now. It stays until the next submit, or the page would jump while people type.
  states: ['focus', 'complete'],
  // It only looks for it, at each `field`.
  attributes: { invalid: [] },
  optional: ['invalid'],
} as const;
