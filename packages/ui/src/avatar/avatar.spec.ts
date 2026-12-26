export const avatarSpec = {
  name: 'avatar',
  slots: ['avatar', 'avatar-image', 'avatar-initials', 'avatar-group', 'avatar-more'],
  axes: { size: ['md', 'xs', 'sm', 'lg', 'xl'], shape: ['circle', 'square'] },
  states: [],
  attributes: { color: ['blue', 'orange', 'teal', 'yellow', 'purple', 'pink', 'green', 'gray'] },
  // `structure.css` turns it into `--ui-category-*`.
  optional: ['color'],
} as const;
