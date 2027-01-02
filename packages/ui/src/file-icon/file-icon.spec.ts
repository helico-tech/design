export const fileIconSpec = {
  name: 'file-icon',
  slots: ['file-icon'],
  axes: { size: ['md', 'xs', 'sm', 'lg', 'xl'] },
  attributes: {
    kind: ['unknown', 'folder', 'picture', 'sound', 'video', 'text', 'table', 'slides', 'code', 'archive', 'font'],
  },
  states: [],
  optional: ['kind'],
} as const;
