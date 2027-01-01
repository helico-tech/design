export const stepsSpec = {
  name: 'steps',
  slots: ['steps', 'steps-summary', 'steps-list', 'steps-item', 'steps-step', 'steps-number', 'steps-label'],
  axes: { orientation: ['horizontal', 'vertical'], layout: ['line', 'list', 'numbers'] },
  states: ['hover', 'focus', 'disabled', 'complete', 'selected', 'invalid'],
} as const;
