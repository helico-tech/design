export const confirmDialogSpec = {
  name: 'confirm-dialog',
  slots: [
    'confirm-dialog-backdrop',
    'confirm-dialog-viewport',
    'confirm-dialog',
    'confirm-dialog-icon',
    'confirm-dialog-title',
    'confirm-dialog-description',
    'confirm-dialog-body',
    'confirm-dialog-error',
    'confirm-dialog-footer',
  ],
  axes: { tone: ['neutral', 'danger'] },
  states: [],
  // The scrim of every layer is in `layer.css`.
  structural: ['confirm-dialog-backdrop'],
} as const;
