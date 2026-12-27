export const imageSpec = {
  name: 'image',
  slots: ['image', 'image-frame', 'image-picture', 'image-fallback', 'image-caption'],
  axes: { fit: ['cover', 'contain'] },
  // Empty: there is no picture, or it could not be loaded.
  states: ['loading', 'empty'],
  attributes: { flush: [] },
} as const;
