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
  axes: { status: ['ready', 'loading', 'refreshing', 'empty', 'error', 'stale'] },
  states: ['loading'],
} as const;
