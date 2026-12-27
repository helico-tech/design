export const commandPaletteSpec = {
  name: 'command-palette',
  // The rows are those of `option-list`.
  slots: [
    'command-palette-backdrop',
    'command-palette-viewport',
    'command-palette',
    'command-palette-search',
    'command-palette-icon',
    'command-palette-page',
    'command-palette-input',
    'command-palette-footer',
  ],
  axes: {},
  states: [],
  structural: ['command-palette-backdrop', 'command-palette-viewport'],
} as const;
