export const asyncBoundarySpec = {
  name: 'async-boundary',
  slots: [
    'async-boundary',
    'async-boundary-content',
    'async-boundary-skeleton',
    'async-boundary-empty',
    'async-boundary-error',
    'async-boundary-refreshing',
    'async-boundary-stale',
    'async-boundary-updated',
  ],
  axes: {},
  states: ['loading'],
  // No variant: it says which of the slots is there, and that slot has the look. The same box may hold two of them.
  attributes: { status: ['ready', 'loading', 'refreshing', 'empty', 'error', 'stale'] },
} as const;
