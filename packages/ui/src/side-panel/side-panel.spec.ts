export const sidePanelSpec = {
  name: 'side-panel',
  slots: [
    'side-panel',
    'side-panel-header',
    'side-panel-title',
    'side-panel-description',
    'side-panel-actions',
    'side-panel-body',
    'side-panel-footer',
  ],
  axes: { side: ['end', 'start'] },
  states: [],
  // Its size where nothing else gives it one, such as a pane of a `SplitView`.
  attributes: { size: ['md', 'sm', 'lg'] },
  optional: ['size'],
} as const;
