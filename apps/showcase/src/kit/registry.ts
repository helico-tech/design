import type * as React from 'react';
import contract from '@helico-tech/ui/slots.json';

export interface KitModule {
  default: React.ComponentType;
  /** Shown in a document of their own at `/kit/<component>/<name>`. */
  scenes?: Record<string, React.ComponentType>;
}

const modules = import.meta.glob<KitModule>('../pages/kit/*.tsx');

export interface KitEntry {
  /** Name of the component in `slots.json`. */
  name: string;
  /** `undefined` while the file `src/pages/kit/<name>.tsx` does not exist. `pnpm check` reports it. */
  load: (() => Promise<KitModule>) | undefined;
}

export const kitEntries: readonly KitEntry[] = contract.components.map(({ name }) => ({
  name,
  load: modules[`../pages/kit/${name}.tsx`],
}));
