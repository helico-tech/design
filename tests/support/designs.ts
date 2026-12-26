import type { DesignDefinition } from '@helico-tech/ui';
import { plain } from './plain-design';

const modules = import.meta.glob<Record<string, unknown>>('../../packages/design-*/src/index.ts', { eager: true });
import.meta.glob('../../packages/design-*/src/styles.css', { eager: true });

/** The design packages, found by folder. A new one is tested without a change here. */
export const packagedDesigns: readonly DesignDefinition[] = Object.entries(modules).map(([file, module]) => {
  const id = /design-([^/]+)\//.exec(file)?.[1] ?? '';
  const design = module[id] as DesignDefinition | undefined;
  if (!design) throw new Error(`${file} does not export "${id}".`);
  return design;
});

/** Also a bare one that only the tests have. Behaviour may not depend on the looks of a design. */
export const designs: readonly DesignDefinition[] = [...packagedDesigns, plain];
