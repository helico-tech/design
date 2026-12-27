export const badgeSpec = {
  name: 'badge',
  slots: ['badge', 'badge-dot', 'badge-icon', 'badge-label'],
  axes: {
    appearance: ['tint', 'outline', 'solid', 'dot', 'count'],
    tone: ['neutral', 'info', 'success', 'warning', 'danger'],
    size: ['md', 'sm'],
  },
  states: [],
} as const;
