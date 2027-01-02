export const slotPickerSpec = {
  name: 'slot-picker',
  // The days are a `Calendar`, and the times a `RadioGroup` with the appearance `card` in a `Field`.
  // The label of that field is the day, and its description the time zone.
  slots: [
    'slot-picker',
    'slot-picker-days',
    'slot-picker-times',
    // The chosen time in words, when it is not among the times in view.
    'slot-picker-chosen',
  ],
  axes: {},
  // The states of a time are those of `radio-group`.
  states: ['disabled'],
  structural: ['slot-picker-days'],
} as const;
