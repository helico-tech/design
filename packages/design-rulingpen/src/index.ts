import { defineDesign, type DesignDefinition } from '@helico-tech/ui';
import { rulingpenIcons } from './icons';

/**
 * A drawing sheet: one ink, line weights and hatch, a title block, and a red pencil for what is wrong. Import
 * `@helico-tech/design-rulingpen/styles.css` once. The app loads the fonts
 * IBM Plex Sans, IBM Plex Mono and National Park.
 */
export const rulingpen: DesignDefinition = defineDesign({
  id: 'rulingpen',
  name: 'Rulingpen',
  icons: rulingpenIcons,
  options: {
    density: 'regular',
    select: { overlapTrigger: false },
    dialog: { presentation: 'center', closeButton: true },
    tooltip: { delay: 400, offset: 6 },
    formSection: { fieldOrientation: 'vertical' },
    appShell: {
      regular: {
        contentBar: {
          rows: [
            { start: ['sidebarToggle', 'title'], end: ['search', 'actions', 'inspectorToggle'] },
            { start: ['views'], end: ['viewActions'] },
          ],
          controlSize: 'md',
          toolbarDisplay: 'label',
        },
        // The title block.
        contentFooter: {
          rows: [{ start: ['brand'], end: ['account'] }, { start: ['breadcrumbs'] }],
          controlSize: 'md',
          toolbarDisplay: 'icon',
        },
        omit: ['history'],
      },
      narrow: {
        contentBar: {
          rows: [{ start: ['sidebarToggle', 'title'], end: ['inspectorToggle'] }],
          controlSize: 'md',
          toolbarDisplay: 'icon',
        },
        pageHeader: {
          rows: [{ start: ['views'], end: ['search', 'viewActions'] }, { start: ['actions'] }],
          controlSize: 'md',
          toolbarDisplay: 'label',
        },
        contentFooter: { rows: [{ start: ['brand'], end: ['account'] }], controlSize: 'md', toolbarDisplay: 'icon' },
        // The bar already names the page, and the drawer shows where it belongs.
        omit: ['breadcrumbs', 'history'],
      },
      // No part stands on the sidebar.
      closed: null,
      // The title block stands far from the title, so the path names the page too.
      breadcrumbs: 'full',
      collapsedSidebar: 'hidden',
      sidebarRange: [200, 360],
      inspectorRange: [280, 480],
    },
  },
});
