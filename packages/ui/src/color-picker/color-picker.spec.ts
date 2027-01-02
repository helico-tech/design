export const colorPickerSpec = {
  name: 'color-picker',
  slots: ['color-picker', 'color-area', 'color-area-point', 'color-sliders', 'color-picker-error'],
  axes: { format: ['hex', 'rgb', 'hsl', 'oklch'] },
  states: ['dragging'],
} as const;
