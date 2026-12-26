import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import type { Image } from './score.ts';

export const root: string = path.resolve(import.meta.dirname, '../../..');
const folder = path.join(root, 'tools/native-reference/output/legacy-sdk15');

export const schemes = ['light', 'dark'] as const;
export type Scheme = (typeof schemes)[number];

interface ManifestEntry {
  id: string;
  kind: string;
  scheme: Scheme;
  file: string;
}

export interface Reference extends Image {
  /** Says whether a stored score belongs to this picture. */
  hash: string;
}

/** The pictures of real controls. They show Apple's interface, so they stay on this Mac and are not in git. */
export class MissingReferences extends Error {
  constructor(missing: string) {
    super(
      [
        `The reference images are not here: ${missing}`,
        '',
        'NOTHING WAS MEASURED. They show Apple UI, so git ignores them. Make them on a Mac with Xcode, in about 2 minutes:',
        '',
        '    tools/native-reference/run.sh legacy',
        '',
        'Always with "legacy": without it you get the look of the newest macOS, which this design does not follow.',
      ].join('\n'),
    );
    this.name = 'MissingReferences';
  }
}

/** Ids of all captured controls and windows. */
export function captureIds(): string[] {
  const file = path.join(folder, 'manifest.json');
  if (!existsSync(file)) throw new MissingReferences(path.relative(root, file));
  const { entries } = JSON.parse(readFileSync(file, 'utf8')) as { entries: ManifestEntry[] };
  return [...new Set(entries.map(({ id, kind }) => (kind === 'control' ? id : `${kind}.${id}`)))];
}

export function readReference(id: string, scheme: Scheme): Reference {
  const file = path.join(folder, 'controls', scheme, `${id}.png`);
  if (!existsSync(file)) throw new MissingReferences(path.relative(root, file));
  const bytes = readFileSync(file);
  const { data, width, height } = PNG.sync.read(bytes);
  return { data, width, height, hash: createHash('sha256').update(bytes).digest('hex').slice(0, 16) };
}
