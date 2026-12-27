export const kbdSpec = {
  name: 'kbd',
  slots: ['kbd', 'kbd-key'],
  axes: { size: ['md', 'sm'] },
  states: [],
  // Nobody knows yet whose keys to show. The place stays free, and nothing is seen in it.
  attributes: { waiting: [] },
  optional: ['waiting'],
} as const;
