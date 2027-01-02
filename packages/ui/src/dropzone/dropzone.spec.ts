export const dropzoneSpec = {
  name: 'dropzone',
  slots: ['dropzone', 'dropzone-instructions', 'dropzone-page', 'dropzone-message'],
  axes: { size: ['md', 'xs', 'sm', 'lg'], scope: ['area', 'page'] },
  states: ['hover', 'focus', 'disabled', 'invalid', 'target'],
} as const;
