export const floatingPanelSpec = {
  name: 'floating-panel',
  slots: [
    'floating-panel',
    'floating-panel-header',
    'floating-panel-title',
    'floating-panel-move',
    'floating-panel-minimize',
    'floating-panel-close',
    'floating-panel-body',
    'floating-panel-resize',
  ],
  axes: { size: ['md', 'sm', 'lg'] },
  states: ['dragging', 'focus'],
  attributes: {
    // No variant: it says where the panel stands. One beside an element may look as one beside a selection.
    anchor: ['window', 'element', 'selection'],
    minimized: [],
    sized: [],
  },
  optional: ['sized'],
} as const;
