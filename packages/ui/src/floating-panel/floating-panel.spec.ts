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
  axes: { anchor: ['window', 'element', 'selection'], size: ['md', 'sm', 'lg'] },
  states: ['dragging', 'focus'],
  attributes: { minimized: [], sized: [] },
  optional: ['sized'],
} as const;
