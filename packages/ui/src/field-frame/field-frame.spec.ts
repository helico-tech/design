export const fieldFrameSpec = {
  name: 'field-frame',
  slots: ['field-frame'],
  axes: {
    appearance: ['form', 'cell', 'chip', 'plain'],
    size: ['md', 'xs', 'sm', 'lg'],
  },
  states: ['hover', 'focus', 'disabled', 'invalid', 'readonly'],
  attributes: { kind: ['text', 'search', 'area', 'number', 'tags', 'code'] },
  optional: ['kind'],
} as const;
