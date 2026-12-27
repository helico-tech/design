export const tagSpec = {
  name: 'tag',
  slots: ['tag', 'tag-button', 'tag-mark', 'tag-icon', 'tag-label', 'tag-remove', 'tag-group'],
  axes: { size: ['md', 'sm'] },
  states: ['hover', 'active', 'focus', 'disabled', 'selected'],
  attributes: { color: ['blue', 'orange', 'teal', 'yellow', 'purple', 'pink', 'green', 'gray'] },
  // `structure.css` turns it into `--ui-category-*`.
  optional: ['color'],
  structural: ['tag-group'],
} as const;
