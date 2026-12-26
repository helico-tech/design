import { createIcons, defineDesign, type DesignDefinition, type ShellLayout } from '@helico-tech/ui';
import { type DesignSource, designSources } from 'virtual:designs';

export interface LoadedDesign {
  id: string;
  definition: DesignDefinition;
  /** What does not work yet. The page says so, and shows the rest. */
  problems: readonly string[];
}

const plainLayout: ShellLayout = {
  topBar: {
    controlSize: 'md',
    toolbarDisplay: 'label',
    rows: [
      {
        start: ['sidebarToggle', 'brand', 'breadcrumbs'],
        center: ['search'],
        end: ['history', 'inspectorToggle', 'account'],
      },
      { start: ['title'], end: ['actions'] },
      { start: ['views'], end: ['viewActions'] },
    ],
  },
  omit: [],
};

/** Stands in for a design that has no `index.ts` yet, so that its CSS can already be seen. */
function plainDefinition(id: string): DesignDefinition {
  return defineDesign({
    id,
    name: `${id} (no definition)`,
    icons: createIcons({ strokeWidth: 2 }),
    options: {
      density: 'regular',
      select: { overlapTrigger: false },
      dialog: { presentation: 'center', closeButton: true },
      tooltip: { delay: 600, offset: 6 },
      formSection: { fieldOrientation: 'vertical' },
      appShell: {
        regular: plainLayout,
        narrow: plainLayout,
        closed: null,
        breadcrumbs: 'full',
        collapsedSidebar: 'hidden',
        sidebarRange: [180, 400],
        inspectorRange: [240, 480],
      },
    },
  });
}

function isDefinition(value: unknown): value is DesignDefinition {
  return typeof value === 'object' && value !== null && 'id' in value && 'icons' in value && 'options' in value;
}

async function loadDesign(source: DesignSource): Promise<LoadedDesign> {
  const problems: string[] = [];
  const load = async <Result>(name: string, part?: () => Promise<Result>): Promise<Result | undefined> => {
    if (!part) {
      problems.push(`${name} does not exist yet`);
      return undefined;
    }
    try {
      return await part();
    } catch (error) {
      problems.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
      return undefined;
    }
  };
  // The styles contain the tokens. The token file alone is only needed while there are no styles.
  const styles = await load('styles.css', source.styles);
  if (styles === undefined) await load('tokens.gen.css', source.tokens);
  const module = await load('index.ts', source.definition);
  // A package may export more than one definition. The one with the name of the package is the design.
  const definition = module?.[source.id];
  if (module && !isDefinition(definition)) problems.push(`index.ts has no export "${source.id}"`);
  return { id: source.id, definition: isDefinition(definition) ? definition : plainDefinition(source.id), problems };
}

export function loadDesigns(): Promise<LoadedDesign[]> {
  return Promise.all(designSources.map(loadDesign));
}
