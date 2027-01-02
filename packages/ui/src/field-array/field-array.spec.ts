export const fieldArraySpec = {
  name: 'field-array',
  slots: [
    'field-array',
    'field-array-row',
    'field-array-fields',
    'field-array-name',
    'field-array-remove',
    'field-array-add',
  ],
  axes: { layout: ['rows', 'cards'] },
  states: ['disabled', 'dragging'],
} as const;
