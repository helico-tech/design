import { createIcons, defineDesign, type DesignDefinition, type ShellLayout } from '@helico-tech/ui';
import { publicTokens, type TokenType } from '@helico-tech/ui/tokens';

/**
 * A third design that is no more than the contract asks: tokens, icons, options and its own order of the shell. If the
 * components need something else to work, this design breaks before a real new one does.
 */

const layout: ShellLayout = {
  topBar: {
    controlSize: 'sm',
    toolbarDisplay: 'icon',
    rows: [
      { start: ['brand'], center: ['title'], end: ['account'] },
      { start: ['sidebarToggle', 'history'], center: ['search'], end: ['actions', 'inspectorToggle'] },
    ],
  },
  contentFooter: { controlSize: 'xs', toolbarDisplay: 'label', rows: [{ end: ['breadcrumbs'] }] },
  omit: [],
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
      regular: layout,
      narrow: layout,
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
  fontFamily: 'monospace',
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
};

const tokens = Object.entries(publicTokens).map(
  ([name, type]) => `--ui-${name}: ${special[name] ?? valueOfType[type]};`,
);
const sheet = new CSSStyleSheet();
sheet.replaceSync(`@layer theme { [data-design='plain'] { ${tokens.join(' ')} color: var(--ui-color-text); } }`);
document.adoptedStyleSheets.push(sheet);
