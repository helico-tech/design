export const dialogSpec = {
  name: 'dialog',
  slots: [
    'dialog-backdrop',
    'dialog-viewport',
    'dialog',
    'dialog-header',
    'dialog-title',
    'dialog-description',
    'dialog-body',
    'dialog-footer',
  ],
  axes: { size: ['md', 'sm', 'lg'] },
  states: [],
  // Comes from the option of the design, so each design only knows its own.
  attributes: { presentation: ['center', 'sheet'] },
  optional: ['presentation'],
  // The scrim of every layer is in `layer.css`.
  structural: ['dialog-backdrop'],
} as const;
