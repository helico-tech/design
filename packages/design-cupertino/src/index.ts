import { defineDesign, type DesignDefinition, type ShellLayout } from '@helico-tech/ui';
import { icons } from './icons';

/**
 * One window: a full-height sidebar, and next to it a toolbar with the title in it. A Mac window never shows the name
 * of its own app, so `brand` has no place here; the drawer on a narrow screen uses it as its title.
 */
const regular: ShellLayout = {
  sidebarBar: { rows: [{ end: ['sidebarToggle'] }], controlSize: 'lg', toolbarDisplay: 'icon' },
  sidebarFooter: { rows: [{ start: ['account'] }], controlSize: 'md', toolbarDisplay: 'icon' },
  contentBar: {
    rows: [
      { start: ['history', 'title'], end: ['actions', 'search', 'inspectorToggle'] },
      // A bar of its own, as for the scope of a search on a Mac. In the toolbar they would cut the title in a small window.
      { start: ['views'], end: ['viewActions'] },
    ],
    controlSize: 'lg',
    toolbarDisplay: 'icon',
  },
  // The path bar at the bottom of the window.
  contentFooter: { rows: [{ start: ['breadcrumbs'] }], controlSize: 'sm', toolbarDisplay: 'icon' },
  omit: ['brand'],
};

const narrow: ShellLayout = {
  ...regular,
  sidebarBar: undefined,
  contentBar: {
    rows: [
      { start: ['sidebarToggle', 'title'], end: ['actions', 'inspectorToggle'] },
      { start: ['views'], end: ['viewActions'] },
      { start: ['search'] },
    ],
    controlSize: 'lg',
    toolbarDisplay: 'icon',
  },
  // On a phone the browser has its own way back, and next to two more buttons the title has no room.
  omit: ['brand', 'history'],
};

/** The look of macOS 15. Where the native colours are too weak to read (WCAG AA), it uses slightly stronger ones. */
export const cupertino: DesignDefinition = defineDesign({
  id: 'cupertino',
  name: 'Cupertino',
  icons,
  options: {
    density: 'regular',
    select: { overlapTrigger: true },
    dialog: { presentation: 'sheet', closeButton: false },
    tooltip: { delay: 1500, offset: 6 },
    formSection: { fieldOrientation: 'horizontal' },
    appShell: {
      regular,
      narrow,
      closed: null,
      // The path bar is at the other end of the window, so it names the page too.
      breadcrumbs: 'full',
      collapsedSidebar: 'hidden',
      sidebarRange: [180, 340],
      inspectorRange: [220, 420],
    },
  },
  attributes: { 'data-cup-fidelity': 'accessible' },
});

/**
 * The exact native colours, also where white on blue is only 3:1 and secondary text only 3.8:1, and mini controls with
 * letters of 9 px instead of 10. For comparing with real macOS, and for an app whose owner accepts that. Same stylesheet.
 */
export const cupertinoFaithful: DesignDefinition = defineDesign({
  ...cupertino,
  name: 'Cupertino, native contrast',
  attributes: { 'data-cup-fidelity': 'faithful' },
});
