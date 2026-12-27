import { defineDesign, type DesignDefinition } from '@helico-tech/ui';
import { lampblackIcons } from './icons';

/**
 * For work that people do all day with the keyboard: one rounded panel on a dim frame, dense rows without lines, and
 * colour only where it says something. Import `@helico-tech/design-lampblack/styles.css` once. The app loads the
 * variable fonts Inter and JetBrains Mono.
 */
export const lampblack: DesignDefinition = defineDesign({
  id: 'lampblack',
  name: 'Lampblack',
  icons: lampblackIcons,
  options: {
    density: 'regular',
    select: { overlapTrigger: false },
    dialog: { presentation: 'center', closeButton: true },
    tooltip: { delay: 450, offset: 6 },
    formSection: { fieldOrientation: 'horizontal' },
    appShell: {
      regular: {
        // The account stands below: a name next to the name of the product has no room in 240 px.
        sidebarBar: {
          rows: [{ start: ['brand'] }, { start: ['search'] }],
          controlSize: 'md',
          toolbarDisplay: 'icon',
        },
        sidebarFooter: { rows: [{ start: ['account'] }], controlSize: 'md', toolbarDisplay: 'icon' },
        contentBar: {
          rows: [
            {
              start: ['sidebarToggle', 'history', 'breadcrumbs', 'title'],
              end: ['actions', 'inspectorToggle'],
            },
            { start: ['views'], end: ['viewActions'] },
          ],
          controlSize: 'md',
          toolbarDisplay: 'primaryLabel',
        },
        omit: [],
      },
      narrow: {
        contentBar: {
          rows: [
            { start: ['sidebarToggle', 'title'], end: ['actions', 'inspectorToggle'] },
            // Two bars and not three: the search takes the room between the views and their options.
            { start: ['views'], end: ['search', 'viewActions'] },
          ],
          controlSize: 'lg',
          toolbarDisplay: 'icon',
        },
        sidebarFooter: { rows: [{ start: ['account'] }], controlSize: 'lg', toolbarDisplay: 'icon' },
        omit: ['brand', 'breadcrumbs', 'history'],
      },
      // No sidebar: search and the person move into the first bar, so that a page without views has only that one. The path
      // says enough without the brand.
      closed: {
        contentBar: {
          rows: [
            {
              start: ['sidebarToggle', 'history', 'breadcrumbs', 'title'],
              end: ['search', 'actions', 'inspectorToggle', 'account'],
            },
            { start: ['views'], end: ['viewActions'] },
          ],
          controlSize: 'md',
          toolbarDisplay: 'primaryLabel',
        },
        omit: ['brand'],
      },
      // The title stands right after the path and ends it.
      breadcrumbs: 'parents',
      collapsedSidebar: 'hidden',
      sidebarRange: [208, 320],
      inspectorRange: [280, 480],
    },
  },
});
