export const attachmentSpec = {
  name: 'attachment',
  slots: [
    'attachment',
    'attachment-group',
    'attachment-preview',
    'attachment-details',
    'attachment-name',
    'attachment-stem',
    'attachment-extension',
    'attachment-size',
    'attachment-announcement',
    'attachment-actions',
    'attachment-retry',
    'attachment-remove',
  ],
  axes: {
    status: ['ready', 'waiting', 'uploading', 'processing', 'failed'],
    layout: ['row', 'tile', 'chip'],
    tone: ['neutral', 'warning', 'danger'],
  },
  states: ['hover', 'focus', 'selected', 'loading', 'invalid', 'struck'],
  structural: ['attachment-stem', 'attachment-extension'],
} as const;
