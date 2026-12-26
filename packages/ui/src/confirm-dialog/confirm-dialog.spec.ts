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
} as const;
