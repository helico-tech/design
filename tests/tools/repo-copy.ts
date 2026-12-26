import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { type DesignPackage, designPackages } from '@helico-tech/design-build/paths';
import { onTestFinished } from 'vitest';

export interface DesignCopy extends DesignPackage {
  edit: (file: string, change: (content: string) => string) => void;
  /** All CSS files, for something that several of them may do together. */
  editAll: (change: (css: string) => string) => void;
}

/** A design package in a temporary folder, to break on purpose. */
export function copyDesign(id: string): DesignCopy {
  const original = designPackages().find((design) => design.id === id);
  if (!original) throw new Error(`There is no packages/design-${id}.`);
  const dir = mkdtempSync(path.join(tmpdir(), `design-${id}-`));
  onTestFinished(() => rmSync(dir, { recursive: true }));
  for (const folder of ['src', 'tokens'])
    cpSync(path.join(original.dir, folder), path.join(dir, folder), { recursive: true });
  return {
    id,
    dir,
    edit(file, change) {
      const target = path.join(dir, file);
      const before = existsSync(target) ? readFileSync(target, 'utf8') : '';
      const after = change(before);
      if (after === before) throw new Error(`The edit of ${file} changed nothing, so the test would prove nothing.`);
      writeFileSync(target, after);
    },
    editAll(change) {
      for (const name of readdirSync(path.join(dir, 'src')).filter((file) => file.endsWith('.css'))) {
        const target = path.join(dir, 'src', name);
        writeFileSync(target, change(readFileSync(target, 'utf8')));
      }
    },
  };
}
