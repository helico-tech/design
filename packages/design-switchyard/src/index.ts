import { defineDesign, type DesignDefinition } from '@helico-tech/ui';
import { switchyardIcons } from './icons';

/**
 * A console on the web: one bar for the whole app, a page header that scrolls with its page, and cards that lie as a
 * sheet in a tray. Import `@helico-tech/design-switchyard/styles.css` once. The app loads the fonts Inter and Geist Mono.
 */
export const switchyard: DesignDefinition = defineDesign({
  id: 'switchyard',
  name: 'Switchyard',
  icons: switchyardIcons,
  options: {
    density: 'regular',
    select: { overlapTrigger: false },
    dialog: { presentation: 'center', closeButton: true },
    tooltip: { delay: 400, offset: 6 },
    formSection: { fieldOrientation: 'vertical' },
    appShell: {
      regular: {
        topBar: {
          rows: [{ start: ['brand', 'breadcrumbs'], end: ['search', 'inspectorToggle', 'account'] }],
          controlSize: 'sm',
          toolbarDisplay: 'icon',
        },
        pageHeader: {
          rows: [
            { start: ['title'], end: ['actions'] },
            { start: ['views'], end: ['viewActions'] },
          ],
          controlSize: 'md',
          toolbarDisplay: 'label',
        },
        sidebarFooter: { rows: [{ start: ['sidebarToggle'] }], controlSize: 'sm', toolbarDisplay: 'icon' },
        // The browser has its own back and forward.
        omit: ['history'],
      },
      narrow: {
        topBar: {
          rows: [{ start: ['sidebarToggle', 'brand'], end: ['inspectorToggle', 'account'] }],
          controlSize: 'sm',
          toolbarDisplay: 'icon',
        },
        pageHeader: {
          rows: [
            { start: ['breadcrumbs'], end: ['search'] },
            { start: ['title'], end: ['actions'] },
            { start: ['views'], end: ['viewActions'] },
          ],
          controlSize: 'md',
          toolbarDisplay: 'label',
        },
        omit: ['history'],
      },
      closed: null,
      // The path is in the bar of the app, far from the title of the page.
      breadcrumbs: 'full',
      collapsedSidebar: 'rail',
      sidebarRange: [208, 384],
      inspectorRange: [280, 480],
    },
  },
});
