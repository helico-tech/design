export const panelGridSpec = {
  name: 'panel-grid',
  slots: [
    'panel-grid',
    'panel-section',
    'panel-section-title',
    'panel',
    'panel-header',
    'panel-title',
    'panel-description',
    'panel-actions',
    'panel-handle',
    'panel-body',
    'panel-resize',
  ],
  axes: { variant: ['card', 'flush'] },
  states: ['hover', 'focus', 'dragging', 'loading'],
  attributes: {
    // People can move the panels now.
    editable: [],
    // One column, as on a phone.
    narrow: [],
  },
  optional: ['editable', 'narrow'],
  structural: ['panel-section'],
} as const;
