export const fileIconSpec = {
  name: 'file-icon',
  slots: ['file-icon'],
  axes: {
    size: ['md', 'xs', 'sm', 'lg', 'xl'],
    kind: ['unknown', 'folder', 'picture', 'sound', 'video', 'text', 'table', 'slides', 'code', 'archive', 'font'],
  },
  states: [],
} as const;
