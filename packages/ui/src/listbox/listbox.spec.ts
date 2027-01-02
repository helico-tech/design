export const listboxSpec = {
  name: 'listbox',
  // The rows are the `option`s of `option-list`. Here people also point at them without a popup, and they get the focus
  // themselves. So `data-highlighted`, on the one that has it, is what shows the focus, and not a state `focus`.
  slots: [
    'listbox',
    'listbox-search',
    // One option, with the name of its group above it when it is the first of that group.
    'listbox-line',
    'listbox-space',
    'listbox-footer',
  ],
  axes: { frame: ['box', 'plain'] },
  states: ['hover', 'disabled', 'invalid'],
  attributes: {
    // A group starts here, and there are options above it.
    divided: [],
    index: ['*'],
    // On an `option`. The rules for them are in `option-list`.
    highlighted: [],
    selected: [],
    fill: [],
    readonly: [],
  },
  optional: ['index', 'highlighted', 'selected', 'fill', 'readonly'],
  structural: ['listbox-space'],
} as const;
