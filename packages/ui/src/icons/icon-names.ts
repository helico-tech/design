/**
 * Icons that components draw themselves. The name says what the icon means, so a design can choose another glyph:
 * `selectArrow` is one chevron on the web and an up/down pair on a Mac. App icons are plain `ReactNode` props.
 */
export const iconNames = [
  'back',
  'breadcrumbSeparator',
  'check',
  'checkMixed',
  'clear',
  'close',
  'danger',
  'decrease',
  'disclosure',
  'forward',
  'increase',
  'inspector',
  'menu',
  'more',
  'scrollDown',
  'scrollUp',
  'search',
  'selectArrow',
  'sidebar',
  'spinner',
] as const;

export type IconName = (typeof iconNames)[number];
export type IconSet = Readonly<Record<IconName, React.ReactNode>>;
