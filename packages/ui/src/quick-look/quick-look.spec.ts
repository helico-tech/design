export const quickLookSpec = {
  name: 'quick-look',
  // In the body of a `Dialog` or a `FloatingPanel`, which have the surface, the title and the button that closes.
  slots: [
    'quick-look',
    'quick-look-preview',
    // The buttons to go on, and what people can do with the thing.
    'quick-look-bar',
    'quick-look-actions',
  ],
  axes: {},
  states: [],
  attributes: {
    // peek: beside the list, which keeps the focus. dialog: on top of everything.
    mode: ['dialog', 'peek'],
  },
  optional: ['mode'],
} as const;
