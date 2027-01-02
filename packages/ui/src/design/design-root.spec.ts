/**
 * The ground of a scope: font, text colour and, with `data-painted`, the background. `portal-scope` holds popups. The other
 * attributes are the settings of the scope. Tokens follow them, so rules seldom need them. `data-rail` is there on a phone
 * with a `NavRail`, and says where the room for it goes.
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
    rail: ['page', 'shell'],
  },
  optional: ['contained', 'design', 'scheme', 'density', 'accent', 'transparency', 'window', 'rail'],
} as const;
