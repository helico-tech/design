export const layerSpec = {
  name: 'layer',
  slots: ['layer-arrow'],
  axes: {
    // On the element of another component that floats above the page. Its surface, edge, shadow and motion come from here.
    layer: ['panel', 'list', 'modal', 'drawer', 'note', 'backdrop'],
  },
  states: [],
  everywhere: ['layer'],
} as const;
