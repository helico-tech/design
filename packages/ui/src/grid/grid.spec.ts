export const gridSpec = {
  name: 'grid',
  slots: ['grid'],
  axes: {
    columns: ['3', '1', '2', '4', '5', '6'],
    // Of one column. With less room there are fewer columns.
    'min-width': ['md', 'xs', 'sm', 'lg'],
    gap: ['md', 'none', 'xs', 'sm', 'lg', 'xl'],
    align: ['stretch', 'start', 'center'],
  },
  states: [],
  structural: true,
} as const;
