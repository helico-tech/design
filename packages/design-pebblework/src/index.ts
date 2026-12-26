import { defineDesign, type DesignDefinition } from '@helico-tech/ui';
import { pebbleworkIcons } from './icons';

export const pebblework: DesignDefinition = defineDesign({
  id: 'pebblework',
  name: 'Pebblework',
  icons: pebbleworkIcons,
  options: {
    density: 'regular',
    select: { overlapTrigger: false },
    dialog: { presentation: 'center', closeButton: true },
    tooltip: { delay: 500, offset: 8 },
    formSection: { fieldOrientation: 'vertical' },
    appShell: {
      regular: {
        sidebarBar: {
          rows: [{ start: ['brand'], end: ['sidebarToggle'] }],
          controlSize: 'sm',
          toolbarDisplay: 'icon',
        },
        sidebarFooter: { rows: [{ start: ['account'] }], controlSize: 'md', toolbarDisplay: 'icon' },
        contentBar: {
          rows: [
            { start: ['breadcrumbs'], end: ['inspectorToggle'] },
            { start: ['title'], end: ['search', 'actions'] },
            { start: ['views'], end: ['viewActions'] },
          ],
          controlSize: 'lg',
          toolbarDisplay: 'label',
        },
        // The browser has its own back and forward.
        omit: ['history'],
      },
      narrow: {
        contentBar: {
          rows: [{ start: ['breadcrumbs'], end: ['inspectorToggle'] }],
          controlSize: 'md',
          toolbarDisplay: 'icon',
        },
        pageHeader: {
          rows: [{ start: ['title'] }, { start: ['views'], end: ['viewActions'] }],
          controlSize: 'md',
          toolbarDisplay: 'icon',
        },
        // The bar for the thumb: only the main action has its name.
        contentFooter: {
          rows: [{ start: ['sidebarToggle'], end: ['actions'] }],
          controlSize: 'lg',
          toolbarDisplay: 'primaryLabel',
        },
        // Below 700 px this region is the foot of the drawer: close to the thumb.
        sidebarFooter: {
          rows: [{ start: ['search'] }, { start: ['account'] }],
          controlSize: 'lg',
          toolbarDisplay: 'icon',
        },
        // The drawer shows the name of the product as its title.
        omit: ['brand', 'history'],
      },
      // The strip of icons keeps brand, button and account. Only a page without a sidebar moves them beside the title.
      closed: null,
      // The title stands right below the path.
      breadcrumbs: 'parents',
      collapsedSidebar: 'rail',
      sidebarRange: [208, 384],
      inspectorRange: [260, 480],
    },
  },
});
