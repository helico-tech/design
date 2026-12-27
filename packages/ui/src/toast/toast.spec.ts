export const toastSpec = {
  name: 'toast',
  slots: [
    'toast-viewport',
    'toast',
    'toast-icon',
    'toast-text',
    'toast-title',
    'toast-description',
    'toast-action',
    'toast-close',
  ],
  axes: { tone: ['neutral', 'info', 'success', 'warning', 'danger'] },
  states: ['loading'],
  attributes: {
    // From Base UI. There are more than fit: `structure.css` hides the oldest.
    limited: [],
    // While a finger pulls it. `structure.css` moves it.
    swiping: [],
  },
  optional: ['limited', 'swiping'],
  structural: ['toast-text'],
} as const;
