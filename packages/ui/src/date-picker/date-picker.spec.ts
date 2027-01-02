export const datePickerSpec = {
  name: 'date-picker',
  // The field is that of `date-field`, with an `IconButton` in an `InputGroup`. What opens is a `Popover` with the size `fit`,
  // and a `Drawer` on a phone. `DateRangePicker` and `TimeRangePicker` have the same parts in it.
  slots: [
    'date-picker',
    'date-picker-body',
    // A `Button` for each choice of the app.
    'date-picker-presets',
    'date-picker-main',
  ],
  axes: {},
  states: [],
  structural: ['date-picker'],
} as const;
