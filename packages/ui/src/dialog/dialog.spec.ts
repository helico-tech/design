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
} as const;
