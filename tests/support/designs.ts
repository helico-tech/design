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

const stylesOf = (id: string): HTMLStyleElement[] =>
  [...document.querySelectorAll('style')].filter(({ dataset }) =>
    dataset['viteDevId']?.includes(`/packages/design-${id}/src/`),
  );

/**
 * Switches off the styles of every design that is not in the page, as in an app, which has one. With all of them a browser
 * needs several times as long, and a test in WebKit on a busy computer then runs out of time.
 */
export function wearOnly(...ids: readonly string[]): void {
  const worn = new Set(ids);
  for (const element of document.querySelectorAll<HTMLElement>('[data-design]')) worn.add(element.dataset['design']!);
  for (const { id } of packagedDesigns) for (const { sheet } of stylesOf(id)) sheet!.disabled = !worn.has(id);
}

export function wearAll(): void {
  for (const { id } of packagedDesigns) for (const { sheet } of stylesOf(id)) sheet!.disabled = false;
}

/** The designs in the page that have no styles. A test that brings in another one later finds itself here. */
export const undressed = (): string[] =>
  packagedDesigns
    .map(({ id }) => id)
    .filter(
      (id) =>
        document.querySelector(`[data-design="${id}"]`) !== null &&
        !stylesOf(id).some(({ sheet }) => sheet !== null && !sheet.disabled),
    );
