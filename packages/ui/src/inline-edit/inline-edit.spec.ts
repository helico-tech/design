export const inlineEditSpec = {
  name: 'inline-edit',
  // While people edit there is a `TextField` or a `TextArea` in it, with the appearance `plain`.
  slots: [
    'inline-edit',
    'inline-edit-value',
    'inline-edit-spinner',
    // Why it was not saved.
    'inline-edit-error',
  ],
  axes: {
    // What starts it. Only with `press` the words themselves say that people can press them.
    trigger: ['press', 'keys', 'button'],
    size: ['md', 'xs', 'sm', 'lg'],
  },
  states: ['hover', 'active', 'focus', 'disabled', 'empty'],
  attributes: { editing: [], multiline: [] },
  optional: ['editing', 'multiline'],
  structural: ['inline-edit-spinner'],
} as const;
