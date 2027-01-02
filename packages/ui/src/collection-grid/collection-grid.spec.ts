export const collectionGridSpec = {
  name: 'collection-grid',
  slots: [
    'collection-grid',
    // Empty room as high as the rows that are not in the page.
    'collection-grid-space',
    'collection-grid-group',
    'collection-grid-item',
    // The box in a corner of an item.
    'collection-grid-select',
    'collection-grid-media',
    // Buttons over the other corner, such as a menu. They show while people are at the item, and always for a finger.
    'collection-grid-actions',
    'collection-grid-title',
    // A long name in two parts, so that its end stays.
    'collection-grid-name',
    'collection-grid-description',
    // What people draw with the pointer to choose what is in it.
    'collection-grid-box',
    // Below the last row: more things, or why they did not come.
    'collection-grid-more',
    'collection-grid-empty',
  ],
  // icons: a small picture with its name below. tiles: a picture as wide as its card. edge: only pictures, against each other.
  axes: { layout: ['icons', 'tiles', 'edge'] },
  states: ['hover', 'active', 'focus', 'selected', 'disabled', 'loading', 'empty'],
  attributes: {
    pressable: [],
    // The name is a field now.
    renaming: [],
    // The row of an item, for the script.
    index: ['*'],
    fill: [],
  },
  optional: ['index', 'fill', 'pressable', 'renaming'],
  structural: ['collection-grid-space', 'collection-grid-name'],
} as const;
