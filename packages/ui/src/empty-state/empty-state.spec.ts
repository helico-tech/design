export const emptyStateSpec = {
  name: 'empty-state',
  slots: ['empty-state', 'empty-state-icon', 'empty-state-title', 'empty-state-description', 'empty-state-actions'],
  axes: { size: ['md', 'sm', 'lg'] },
  states: [],
  attributes: { kind: ['empty', 'no-results', 'error', 'no-access'] },
  // Its glyph and its words tell one from the other.
  optional: ['kind'],
  structural: ['empty-state-actions'],
} as const;
