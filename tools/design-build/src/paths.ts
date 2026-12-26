import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

export const root: string = path.resolve(import.meta.dirname, '../../..');
export const uiDir: string = path.join(root, 'packages/ui');
export const kitDir: string = path.join(root, 'apps/showcase/src/pages/kit');
export const pagesDir: string = path.join(root, 'apps/showcase/src/pages');

export interface DesignPackage {
  /** `data-design`, and the package name after `design-`. */
  id: string;
  dir: string;
}

/** Every folder `packages/design-*` is a design. Nothing needs to be registered. */
export function designPackages(): DesignPackage[] {
  return readdirSync(path.join(root, 'packages'))
    .filter((name) => name.startsWith('design-') && existsSync(path.join(root, 'packages', name, 'package.json')))
    .map((name) => ({ id: name.slice('design-'.length), dir: path.join(root, 'packages', name) }));
}
