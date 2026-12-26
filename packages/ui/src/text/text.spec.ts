export const textSpec = {
  name: 'text',
  slots: ['text'],
  axes: {
    variant: ['body', 'caption', 'label', 'heading', 'title', 'code', 'reading'],
    tone: ['default', 'secondary', 'accent', 'success', 'warning', 'danger'],
  },
  states: [],
} as const;
