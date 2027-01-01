export const splitViewSpec = {
  name: 'split-view',
  slots: [
    'split-view',
    'split-pane',
    // Only where one pane shows at a time: the way back to the one before it.
    'split-pane-back',
    'split-pane-header',
    'split-pane-body',
    'split-pane-footer',
    'split-view-divider',
  ],
  axes: { orientation: ['horizontal', 'vertical'] },
  states: ['hover', 'active', 'focus', 'dragging'],
  attributes: {
    // Of a pane with a size of its own. A pane without one takes the room that is left.
    size: ['md', 'sm', 'lg'],
    // The one that shows where there is room for only one.
    shown: [],
    folded: [],
    // Its content scrolls and pads itself. Any other pane needs room around what is in it.
    flush: [],
    // On which side of the divider the pane stands that it makes larger.
    side: ['start', 'end'],
  },
  optional: ['size', 'shown', 'folded', 'flush', 'side'],
  structural: ['split-pane', 'split-pane-body'],
} as const;
