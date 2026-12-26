export const stackSpec = {
  name: 'stack',
  slots: ['stack'],
  axes: {
    direction: ['column', 'row'],
    gap: ['md', 'none', 'xs', 'sm', 'lg', 'xl', '2xl'],
    align: ['stretch', 'start', 'center', 'end', 'baseline'],
    justify: ['start', 'center', 'end', 'between'],
  },
  states: [],
  structural: true,
} as const;
