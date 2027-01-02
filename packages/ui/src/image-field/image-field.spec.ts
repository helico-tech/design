export const imageFieldSpec = {
  name: 'image-field',
  slots: [
    'image-field',
    'image-field-preview',
    'image-field-empty',
    'image-field-actions',
    'image-field-remove',
    'image-field-message',
  ],
  axes: { shape: ['square', 'circle', 'wide'] },
  states: ['loading', 'invalid'],
  attributes: { filled: [] },
  optional: ['filled'],
} as const;
