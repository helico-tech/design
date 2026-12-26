export const segmentedControlSpec = {
  name: 'segmented-control',
  slots: ['segmented-control', 'segmented-control-thumb', 'segment', 'segment-icon', 'segment-label'],
  axes: { size: ['md', 'sm', 'lg'] },
  states: ['hover', 'active', 'focus', 'disabled', 'invalid', 'readonly', 'checked'],
  attributes: { 'full-width': [] },
  /** `structure.css` gives it the width. */
  optional: ['full-width'],
} as const;
