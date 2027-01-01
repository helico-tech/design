export const tableOfContentsSpec = {
  name: 'table-of-contents',
  slots: ['table-of-contents', 'table-of-contents-list', 'table-of-contents-item', 'table-of-contents-link'],
  axes: {},
  states: ['hover', 'focus', 'selected'],
  attributes: { level: ['2', '3', '4', '5', '6'] },
} as const;
