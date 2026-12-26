/**
 * The ground of a scope: font, text colour and, with `data-painted`, the background. `portal-scope` holds popups. The other
 * attributes are the settings of the scope. Tokens follow them, so rules seldom need them.
 */
export const designRootSpec = {
  name: 'design-root',
  slots: ['design-root', 'portal-scope'],
  axes: {},
  states: [],
  attributes: {
    painted: [],
    contained: [],
    design: ['*'],
    scheme: ['system', 'light', 'dark'],
    density: ['regular', 'compact', 'relaxed'],
    accent: ['*'],
    transparency: ['full', 'reduced'],
    window: ['active', 'inactive'],
  },
  optional: ['contained', 'design', 'scheme', 'density', 'accent', 'transparency', 'window'],
} as const;
