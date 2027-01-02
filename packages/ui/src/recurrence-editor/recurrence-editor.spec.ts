export const recurrenceEditorSpec = {
  name: 'recurrence-editor',
  // Its rows are `Field`s with a `Select`, a `NumberField`, a `ToggleGroup` and a `DatePicker`.
  slots: [
    'recurrence-editor',
    // The rule as a sentence.
    'recurrence-editor-summary',
    // The next three dates, below it.
    'recurrence-editor-dates',
    // What the rule says and the editor does not know, with a button that takes it out.
    'recurrence-editor-others',
  ],
  axes: {},
  states: ['disabled'],
} as const;
