export const siteShellSpec = {
  name: 'site-shell',
  slots: [
    'site-shell',
    'site-shell-skip-link',
    'site-shell-header',
    'site-shell-bar',
    'site-shell-brand',
    'site-shell-logo',
    'site-shell-nav',
    'site-shell-link',
    'site-shell-actions',
    'site-shell-menu',
    'site-shell-menu-list',
    'site-shell-body',
    'site-shell-contents',
    'site-shell-contents-title',
    'site-shell-contents-link',
    'site-shell-main',
    'site-shell-footer',
    'site-shell-footer-content',
    'site-shell-note',
  ],
  axes: {},
  states: ['hover', 'active', 'focus', 'selected'],
  attributes: {
    // The header stays at the top while the page scrolls under it.
    sticky: [],
    // Of a link in the list of headings: 2 is a chapter, 3 a part of it.
    level: ['2', '3'],
  },
  optional: ['sticky'],
  structural: ['site-shell', 'site-shell-bar', 'site-shell-menu', 'site-shell-body', 'site-shell-footer-content'],
} as const;
