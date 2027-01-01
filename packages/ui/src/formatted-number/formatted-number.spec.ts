export const formattedNumberSpec = {
  name: 'formatted-number',
  slots: [
    'formatted-number',
    'formatted-number-value',
    'formatted-number-decimal',
    'formatted-number-room',
    'formatted-number-rest',
  ],
  axes: {},
  states: ['empty'],
  structural: ['formatted-number-value', 'formatted-number-decimal', 'formatted-number-room'],
} as const;
