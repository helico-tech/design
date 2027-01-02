export const attachmentSpec = {
  name: 'attachment',
  slots: [
    'attachment',
    'attachment-group',
    'attachment-preview',
    'attachment-details',
    'attachment-name',
    // What there is no room for goes off the start, and the end stays.
    'attachment-start',
    'attachment-end',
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
  structural: ['attachment-start', 'attachment-end'],
} as const;
