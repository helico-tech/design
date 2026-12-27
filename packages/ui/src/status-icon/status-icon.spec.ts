export const statusIconSpec = {
  name: 'status-icon',
  slots: ['status-icon', 'status-icon-mark', 'status-icon-label'],
  axes: {
    tone: ['neutral', 'info', 'success', 'warning', 'danger'],
    size: ['md', 'sm'],
  },
  states: [],
  attributes: {
    status: ['todo', 'backlog', 'active', 'review', 'done', 'cancelled', 'ok', 'late', 'failed', 'off'],
  },
  // Its glyph tells one from the other. A design may also give the mark another shape.
  optional: ['status'],
} as const;
