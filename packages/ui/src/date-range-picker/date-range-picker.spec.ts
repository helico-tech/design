export const dateRangePickerSpec = {
  name: 'date-range-picker',
  // Its parts are those of `date-field`, and what opens is that of `date-picker`.
  slots: [
    'date-range-picker',
    'date-range-picker-fields',
    // The dash between the two dates.
    'date-range-picker-separator',
  ],
  axes: {},
  states: [],
  structural: ['date-range-picker', 'date-range-picker-fields'],
} as const;
