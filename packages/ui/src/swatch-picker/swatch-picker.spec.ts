export const swatchPickerSpec = {
  name: 'swatch-picker',
  slots: ['swatch-picker', 'swatch-option', 'swatch-color', 'swatch-mark'],
  axes: { shape: ['circle', 'square'], size: ['md', 'sm'] },
  states: ['hover', 'focus', 'disabled', 'checked'],
  attributes: { none: [], unchecked: [] },
  optional: ['unchecked'],
} as const;
