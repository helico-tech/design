export const skeletonSpec = {
  name: 'skeleton',
  slots: ['skeleton', 'skeleton-line'],
  axes: { shape: ['text', 'block', 'circle'] },
  states: [],
  attributes: { width: ['full', 'lg', 'md', 'sm'] },
  // `structure.css` makes the widths, so that every design leaves the same room.
  optional: ['width'],
} as const;
