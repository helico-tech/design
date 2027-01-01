import { createIcons, defineDesign, type DesignDefinition, type ShellLayout } from '@helico-tech/ui';
import { publicTokens, type TokenType } from '@helico-tech/ui/tokens';

/**
 * A third design that is no more than the contract asks: tokens, icons, options and its own order of the shell. If the
 * components need something else to work, this design breaks before a real new one does. It also takes the options that no
 * real design takes yet: `closed`, `parents` and `primaryLabel`.
 */

const narrow: ShellLayout = {
  topBar: {
    controlSize: 'sm',
    toolbarDisplay: 'primaryLabel',
    rows: [
      { start: ['brand'], center: ['title'], end: ['account'] },
      { start: ['sidebarToggle', 'history'], center: ['search'], end: ['actions', 'inspectorToggle'] },
    ],
  },
  contentBar: {
    controlSize: 'xs',
    toolbarDisplay: 'icon',
    rows: [{ start: ['viewActions'], center: ['views'] }],
  },
  contentFooter: { controlSize: 'xs', toolbarDisplay: 'label', rows: [{ end: ['breadcrumbs'] }] },
  omit: [],
};

const regular: ShellLayout = {
  ...narrow,
  sidebarBar: { controlSize: 'sm', toolbarDisplay: 'icon', rows: [{ start: ['views'] }] },
  contentBar: { controlSize: 'xs', toolbarDisplay: 'icon', rows: [{ start: ['viewActions'] }] },
};

/** Has a place of its own for the views, which would stand beside the view options without this layout. */
const closed: ShellLayout = {
  ...narrow,
  contentBar: undefined,
  contentFooter: {
    controlSize: 'xs',
    toolbarDisplay: 'label',
    rows: [{ start: ['views', 'viewActions'], end: ['breadcrumbs'] }],
  },
};

export const plain: DesignDefinition = defineDesign({
  id: 'plain',
  name: 'Plain',
  icons: createIcons({ strokeWidth: 1.5 }),
  options: {
    density: 'compact',
    select: { overlapTrigger: false },
    dialog: { presentation: 'sheet', closeButton: true },
    tooltip: { delay: 0, offset: 0 },
    formSection: { fieldOrientation: 'horizontal' },
    appShell: {
      regular,
      narrow,
      closed,
      breadcrumbs: 'parents',
      collapsedSidebar: 'hidden',
      sidebarRange: [100, 300],
      inspectorRange: [100, 300],
    },
  },
});

const valueOfType: Record<TokenType, string> = {
  color: 'light-dark(rgb(40 40 40), rgb(220 220 220))',
  cubicBezier: 'linear',
  dimension: '16px',
  duration: '0ms',
  // Not that of the system: it has other widths on each computer.
  fontFamily: "'Inter Variable', sans-serif",
  fontWeight: '400',
  shadow: 'none',
};
const special: Record<string, string> = {
  'color-canvas': 'light-dark(rgb(255 255 255), rgb(0 0 0))',
  'control-xs': '24px',
  'control-sm': '24px',
  'control-md': '32px',
  'control-lg': '40px',
  'sidebar-width': '200px',
  'inspector-width': '200px',
  'target-size': '24px',
  'text-ui-md': '14px',
  'leading-ui-md': '20px',
};

const tokens = Object.entries(publicTokens).map(
  ([name, type]) => `--ui-${name}: ${special[name] ?? valueOfType[type]};`,
);
const sheet = new CSSStyleSheet();
/** A wrong name gives no error in CSS, only the font of the browser, and that is another one on each computer. */
const token = (name: keyof typeof publicTokens): string => `var(--ui-${name})`;
const font = `${token('weight-regular')} ${token('text-ui-md')} / ${token('leading-ui-md')} ${token('font-ui')}`;
const own = `color: ${token('color-text')}; font: ${font}; font-variant-numeric: tabular-nums;`;
sheet.replaceSync(`@layer theme { [data-design='plain'] { ${tokens.join(' ')} ${own} } }`);
document.adoptedStyleSheets.push(sheet);
