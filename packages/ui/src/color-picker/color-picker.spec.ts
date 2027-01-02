export const colorPickerSpec = {
  name: 'color-picker',
  slots: ['color-picker', 'color-area', 'color-area-point', 'color-sliders', 'color-picker-error'],
  axes: {},
  attributes: { format: ['hex', 'rgb', 'hsl', 'oklch'] },
  optional: ['format'],
  states: ['dragging'],
} as const;
