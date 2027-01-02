export const timeRangePickerSpec = {
  name: 'time-range-picker',
  // Its bar is a `ButtonGroup` with a `Toggle`, and what opens is that of `date-picker`.
  slots: [
    'time-range-picker',
    // The calendar, the two times and the button under the quick choices.
    'time-range-picker-own',
    // In which zone the times are.
    'time-range-picker-zone',
  ],
  axes: {},
  states: [],
  structural: ['time-range-picker'],
} as const;
