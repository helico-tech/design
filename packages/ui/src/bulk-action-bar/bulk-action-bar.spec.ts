export const bulkActionBarSpec = {
  name: 'bulk-action-bar',
  slots: ['bulk-action-bar', 'bulk-action-bar-count', 'bulk-action-bar-actions'],
  // `floating` lies over the end of the list, `inline` stands where the app puts it.
  axes: { placement: ['floating', 'inline'] },
  states: [],
} as const;
