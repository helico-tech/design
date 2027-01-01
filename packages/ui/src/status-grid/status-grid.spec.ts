export const statusGridSpec = {
  name: 'status-grid',
  slots: [
    'status-grid',
    'status-grid-group',
    'status-grid-title',
    'status-grid-cells',
    'status-grid-cell',
    'status-grid-sign',
    'status-grid-foot',
    'status-grid-summary',
    'status-grid-detail',
  ],
  axes: {
    size: ['md', 'sm', 'lg'],
    // Of a cell. `neutral`: nobody knows, or it is switched off.
    tone: ['neutral', 'success', 'warning', 'danger', 'info'],
  },
  states: ['hover', 'focus', 'selected'],
  attributes: { status: ['*'] },
  optional: ['status'],
  structural: ['status-grid-foot', 'status-grid-summary'],
} as const;
