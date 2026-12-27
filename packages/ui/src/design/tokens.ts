/**
 * The public token contract. Every design must define every name in this file, for light and dark.
 *
 * App code, charts and canvases may read these. Values that only one design needs are private to that design
 * (`--cup-*`, `--sy-*`) and must not be read outside it.
 */

export type TokenType = 'color' | 'cubicBezier' | 'dimension' | 'duration' | 'fontFamily' | 'fontWeight' | 'shadow';

/**
 * The eight categorical colours. Fixed order: charts take them from the front and use six at most.
 * They double as local accents (`<DesignProvider accent="purple">`).
 */
export const categoryNames = ['blue', 'orange', 'teal', 'yellow', 'purple', 'pink', 'green', 'gray'] as const;
export type CategoryName = (typeof categoryNames)[number];

export const publicTokens = {
  // Surfaces, from back to front.
  'color-canvas': 'color',
  'color-surface': 'color',
  'color-raised': 'color',
  'color-sunken': 'color',
  'color-overlay': 'color',
  'color-chrome': 'color',
  'color-sidebar': 'color',
  'color-scrim': 'color',

  // Text. `tertiary` and `disabled` are below 4.5:1: never use them for information.
  'color-text': 'color',
  'color-text-secondary': 'color',
  'color-text-tertiary': 'color',
  'color-text-disabled': 'color',
  'color-text-placeholder': 'color',
  'color-link': 'color',
  'color-text-selection': 'color',

  // Lines. `border-control` is the edge that makes a control recognisable.
  'color-separator': 'color',
  'color-border': 'color',
  'color-border-control': 'color',

  // Neutral interaction fills, drawn on top of any surface.
  'color-hover': 'color',
  'color-active': 'color',
  'color-selected': 'color',

  // Accent = interactive. Replaced as a group by a local accent.
  'color-accent': 'color',
  'color-accent-hover': 'color',
  'color-accent-active': 'color',
  'color-on-accent': 'color',
  'color-accent-text': 'color',
  'color-accent-tint': 'color',
  'color-focus': 'color',

  // Brand = identity. Never an action, never a status.
  'color-brand': 'color',
  'color-on-brand': 'color',
  'color-brand-text': 'color',
  'color-brand-tint': 'color',

  // Status. Always shown together with an icon or a word.
  'color-success': 'color',
  'color-on-success': 'color',
  'color-success-text': 'color',
  'color-success-tint': 'color',
  'color-warning': 'color',
  'color-on-warning': 'color',
  'color-warning-text': 'color',
  'color-warning-tint': 'color',
  'color-danger': 'color',
  'color-on-danger': 'color',
  'color-danger-text': 'color',
  'color-danger-tint': 'color',
  'color-info': 'color',
  'color-on-info': 'color',
  'color-info-text': 'color',
  'color-info-tint': 'color',

  // The four looks of a selection.
  'color-selection-focused': 'color',
  'color-on-selection-focused': 'color',
  'color-selection-unfocused': 'color',
  'color-on-selection-unfocused': 'color',
  'color-selection-range': 'color',
  'color-selection-cell': 'color',

  // Categories: fill, text on that fill, a line for charts, a muted ground and a text-safe version.
  'color-blue-fill': 'color',
  'color-blue-on-fill': 'color',
  'color-blue-line': 'color',
  'color-blue-muted': 'color',
  'color-blue-text': 'color',
  'color-orange-fill': 'color',
  'color-orange-on-fill': 'color',
  'color-orange-line': 'color',
  'color-orange-muted': 'color',
  'color-orange-text': 'color',
  'color-teal-fill': 'color',
  'color-teal-on-fill': 'color',
  'color-teal-line': 'color',
  'color-teal-muted': 'color',
  'color-teal-text': 'color',
  'color-yellow-fill': 'color',
  'color-yellow-on-fill': 'color',
  'color-yellow-line': 'color',
  'color-yellow-muted': 'color',
  'color-yellow-text': 'color',
  'color-purple-fill': 'color',
  'color-purple-on-fill': 'color',
  'color-purple-line': 'color',
  'color-purple-muted': 'color',
  'color-purple-text': 'color',
  'color-pink-fill': 'color',
  'color-pink-on-fill': 'color',
  'color-pink-line': 'color',
  'color-pink-muted': 'color',
  'color-pink-text': 'color',
  'color-green-fill': 'color',
  'color-green-on-fill': 'color',
  'color-green-line': 'color',
  'color-green-muted': 'color',
  'color-green-text': 'color',
  'color-gray-fill': 'color',
  'color-gray-on-fill': 'color',
  'color-gray-line': 'color',
  'color-gray-muted': 'color',
  'color-gray-text': 'color',

  // Values as colour, from little to much, in six steps, and the text on each. More steps nobody can tell apart.
  'color-sequential-1': 'color',
  'color-on-sequential-1': 'color',
  'color-sequential-2': 'color',
  'color-on-sequential-2': 'color',
  'color-sequential-3': 'color',
  'color-on-sequential-3': 'color',
  'color-sequential-4': 'color',
  'color-on-sequential-4': 'color',
  'color-sequential-5': 'color',
  'color-on-sequential-5': 'color',
  'color-sequential-6': 'color',
  'color-on-sequential-6': 'color',
  // Values on two sides of a middle: 4 is the middle. Neither side is good or bad, for that there is the status.
  'color-diverging-1': 'color',
  'color-on-diverging-1': 'color',
  'color-diverging-2': 'color',
  'color-on-diverging-2': 'color',
  'color-diverging-3': 'color',
  'color-on-diverging-3': 'color',
  'color-diverging-4': 'color',
  'color-on-diverging-4': 'color',
  'color-diverging-5': 'color',
  'color-on-diverging-5': 'color',
  'color-diverging-6': 'color',
  'color-on-diverging-6': 'color',
  'color-diverging-7': 'color',
  'color-on-diverging-7': 'color',

  // Fonts.
  'font-ui': 'fontFamily',
  'font-reading': 'fontFamily',
  'font-mono': 'fontFamily',
  'weight-regular': 'fontWeight',
  'weight-medium': 'fontWeight',
  'weight-strong': 'fontWeight',

  // Ramp 1: interface text. `md` is the body size of the design.
  'text-ui-xs': 'dimension',
  'text-ui-sm': 'dimension',
  'text-ui-md': 'dimension',
  'text-ui-lg': 'dimension',
  'text-ui-xl': 'dimension',
  'text-ui-2xl': 'dimension',
  'leading-ui-xs': 'dimension',
  'leading-ui-sm': 'dimension',
  'leading-ui-md': 'dimension',
  'leading-ui-lg': 'dimension',
  'leading-ui-xl': 'dimension',
  'leading-ui-2xl': 'dimension',

  // Ramp 2: long text that people read. `md` is the paragraph size.
  'text-reading-sm': 'dimension',
  'text-reading-md': 'dimension',
  'text-reading-lg': 'dimension',
  'text-reading-xl': 'dimension',
  'text-reading-2xl': 'dimension',
  'text-reading-3xl': 'dimension',
  'leading-reading-sm': 'dimension',
  'leading-reading-md': 'dimension',
  'leading-reading-lg': 'dimension',
  'leading-reading-xl': 'dimension',
  'leading-reading-2xl': 'dimension',
  'leading-reading-3xl': 'dimension',

  // Space and shape.
  'space-2xs': 'dimension',
  'space-xs': 'dimension',
  'space-sm': 'dimension',
  'space-md': 'dimension',
  'space-lg': 'dimension',
  'space-xl': 'dimension',
  'space-2xl': 'dimension',
  'space-3xl': 'dimension',
  'radius-sm': 'dimension',
  'radius-md': 'dimension',
  'radius-lg': 'dimension',
  'radius-xl': 'dimension',
  'radius-full': 'dimension',

  // Control heights, and the smallest pointer target (24 px, 44 px for a coarse pointer).
  'control-xs': 'dimension',
  'control-sm': 'dimension',
  'control-md': 'dimension',
  'control-lg': 'dimension',
  'target-size': 'dimension',
  'icon-sm': 'dimension',
  'icon-md': 'dimension',

  // Five row heights. `row` follows the density; read either with useResolvedTokens in a virtual list.
  'row-xs': 'dimension',
  'row-sm': 'dimension',
  'row-md': 'dimension',
  'row-lg': 'dimension',
  'row-xl': 'dimension',
  row: 'dimension',
  'pane-padding': 'dimension',

  // App frame.
  'toolbar-height': 'dimension',
  'sidebar-width': 'dimension',
  'sidebar-rail-width': 'dimension',
  'inspector-width': 'dimension',
  /** Height of everything that is stuck above a scrolling area. A component that sticks adds its own height. */
  'sticky-offset': 'dimension',

  // Elevation.
  'shadow-control': 'shadow',
  'shadow-raised': 'shadow',
  'shadow-overlay': 'shadow',
  'shadow-dialog': 'shadow',

  // Motion. All durations become 0 when the user asks for reduced motion.
  'duration-fast': 'duration',
  'duration-base': 'duration',
  'duration-slow': 'duration',
  'ease-standard': 'cubicBezier',
  'ease-emphasized': 'cubicBezier',
} as const;

export type TokenName = keyof typeof publicTokens;
export type TokenVariable = `--ui-${TokenName}`;

/** `token('color-accent')` gives `var(--ui-color-accent)`, checked by the compiler. */
export function token<Name extends TokenName>(name: Name): `var(--ui-${Name})` {
  return `var(--ui-${name})`;
}
