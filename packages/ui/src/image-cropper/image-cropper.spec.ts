export const imageCropperSpec = {
  name: 'image-cropper',
  slots: [
    'image-cropper',
    'crop-stage',
    'crop-image',
    'crop-frame',
    'crop-resize',
    'crop-message',
    'crop-controls',
    'crop-numbers',
  ],
  axes: { shape: ['free', 'square', 'circle'] },
  states: ['focus', 'dragging', 'loading', 'invalid'],
  structural: ['crop-image'],
} as const;
