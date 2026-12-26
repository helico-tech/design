export const checkboxGroupSpec = {
  name: 'checkbox-group',
  slots: ['checkbox-group', 'checkbox-group-all'],
  axes: { appearance: ['list', 'card'], orientation: ['vertical', 'horizontal'] },
  states: ['disabled', 'invalid'],
} as const;
