import { defineDesign, type DesignDefinition } from '@helico-tech/ui';
import { cellworkIcons } from './icons';

export const cellwork: DesignDefinition = defineDesign({
  id: 'cellwork',
  name: 'Cellwork',
  icons: cellworkIcons,
  options: {
    density: 'regular',
    select: { overlapTrigger: false },
    dialog: { presentation: 'center', closeButton: true },
    tooltip: { delay: 400, offset: 4 },
    formSection: { fieldOrientation: 'vertical' },
    appShell: {
      regular: {
        sidebarBar: {
          rows: [{ start: ['brand'], end: ['sidebarToggle'] }],
          controlSize: 'md',
          toolbarDisplay: 'icon',
        },
        contentBar: {
          rows: [
            { start: ['breadcrumbs'], end: ['search', 'inspectorToggle'] },
            { start: ['title'], end: ['actions'] },
            { start: ['views'], end: ['viewActions'] },
          ],
          controlSize: 'md',
          toolbarDisplay: 'label',
        },
        sidebarFooter: { rows: [{ start: ['account'] }], controlSize: 'md', toolbarDisplay: 'icon' },
        contentFooter: { rows: [{ start: ['history'] }], controlSize: 'md', toolbarDisplay: 'icon' },
        omit: [],
      },
      narrow: {
        contentBar: {
          // On a page without a sidebar the account stands beside the search.
          rows: [{ start: ['sidebarToggle', 'breadcrumbs'], end: ['inspectorToggle'] }, { start: ['search'] }],
          controlSize: 'md',
          toolbarDisplay: 'icon',
        },
        pageHeader: {
          rows: [
            // Each row takes two lines, and more of them push the content below the middle of a phone.
            { start: ['title'], end: ['actions'] },
            { start: ['views'], end: ['viewActions'] },
          ],
          controlSize: 'md',
          toolbarDisplay: 'icon',
        },
        sidebarFooter: { rows: [{ start: ['account'] }], controlSize: 'md', toolbarDisplay: 'icon' },
        // A phone has its own way back, and the drawer has the brand as its title.
        omit: ['history', 'brand'],
      },
      // Brand and account go beside the path when the sidebar is closed.
      closed: null,
      // The title stands right below the path and ends it.
      breadcrumbs: 'parents',
      collapsedSidebar: 'hidden',
      // 26 to 48 cells, and 32 to 60.
      sidebarRange: [208, 384],
      inspectorRange: [256, 480],
    },
  },
});
