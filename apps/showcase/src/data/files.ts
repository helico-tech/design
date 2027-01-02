import { engineRoom, gangway, harbourAfter, harbourBefore, pilotLadder } from './file-demo';

/** With its real size, so that its place is there before it is. */
export interface Photo {
  src: string;
  width: number;
  height: number;
}

export interface Entry {
  id: string;
  name: string;
  changed: string;
  bytes?: number;
  picture?: Photo;
  remote?: boolean;
  folder?: Folder;
}

export interface Folder {
  id: string;
  name: string;
  parent?: Folder;
  count: number;
  denied?: boolean;
}

export const fileNameKey = (name: string): string => name.normalize('NFC').toLowerCase();
export const today = '2027-03-31';
export const root = { id: 'root', name: 'Files', count: 0 } satisfies Folder;
export const photos = { id: 'photos', name: 'Inspection photos', parent: root, count: 10_000 } satisfies Folder;
const drawings = { id: 'drawings', name: 'Ship drawings', parent: root, count: 8_000 } satisfies Folder;
const reports = { id: 'reports', name: 'Survey reports', parent: root, count: 6_982 } satisfies Folder;
const restricted = { id: 'restricted', name: 'Crew records', parent: root, count: 1, denied: true } satisfies Folder;
export const topFolders = [photos, drawings, reports, restricted] as const;

const sections = [
  'East quay',
  'Vessels',
  'Rietgans',
  'Refits',
  '2027',
  'March',
  'Decks',
  'Lower deck',
  'Port side',
  'Frames',
  'Frame 28',
  'Measurements',
];
const deep = sections.reduce<Folder[]>((path, name, index) => {
  path.push({
    id: `survey-${index + 1}`,
    name,
    parent: path.at(-1) ?? root,
    count: index === sections.length - 1 ? 1 : 0,
  });
  return path;
}, []);
export const folders = new Map<string, Folder>([root, ...topFolders, ...deep].map((folder) => [folder.id, folder]));

const subjects = [
  'Gangway',
  'Mooring winch',
  'Vehicle deck',
  'Engine room',
  'Steering gear',
  'East quay',
  'Pilot ladder',
  'Radar mast',
];
const drawn = (name: string): Photo => ({ src: `/pictures/${name}.svg`, width: 1600, height: 900 });
const harbourSize = { width: 360, height: 200 };
/** One for each subject. */
const pictures: readonly Photo[] = [
  gangway,
  drawn('bollard'),
  drawn('ferry'),
  engineRoom,
  drawn('propeller'),
  { src: harbourBefore.src, ...harbourSize },
  pilotLadder,
  drawn('bridge'),
];
/** The quay has a crane since the second round. */
const quayWithCrane: Photo = { src: harbourAfter.src, ...harbourSize };
const pictureAt = (index: number): Photo => (index % 16 === 13 ? quayWithCrane : pictures[index % pictures.length]!);
const extent = (folder: Folder, index: number): Entry => {
  const subject = subjects[index % subjects.length]!;
  const revision = String(Math.floor(index / subjects.length) + 1).padStart(4, '0');
  const ext = folder.id === photos.id ? 'svg' : folder.id === drawings.id ? 'pdf' : 'csv';
  const name =
    folder.id === restricted.id
      ? 'Crew roster confidential.csv'
      : folder.id === 'survey-12'
        ? 'Frame 28 measurements.csv'
        : index === 8
          ? `Rietgans starboard shell plating ultrasonic thickness survey – forward section ${revision} A.${ext}`
          : index === 9
            ? `Rietgans starboard shell plating ultrasonic thickness survey – forward section ${revision} B.${ext}`
            : `${subject} ${revision}.${ext}`;
  const date = new Date(Date.UTC(2027, 2, 31 - (index % 90))).toISOString().slice(0, 10);
  return {
    id: `${folder.id}-${index + 1}`,
    name,
    changed: date,
    bytes: 40_000 + ((index * 1387) % 850_000),
    ...(index === 6 ? { remote: true } : folder.id === photos.id ? { picture: pictureAt(index) } : {}),
  };
};

/** Children of a restricted folder are never part of a search. */
export function* searchableFolders(folder: Folder): Generator<Folder> {
  if (folder.denied) return;
  yield folder;
  for (const child of folders.values()) if (child.parent === folder) yield* searchableFolders(child);
}

const lists = new Map<string, readonly Entry[]>();
/** Only make the entries of folders people visit, and keep their identities when the view changes. */
export function readFolder(folder: Folder): readonly Entry[] {
  const known = lists.get(folder.id);
  if (known) return known;
  const children: Entry[] = [];
  for (const child of folders.values()) {
    if (child.parent === folder) children.push({ id: child.id, name: child.name, changed: today, folder: child });
  }
  const list = [...children, ...Array.from({ length: folder.count }, (_, index) => extent(folder, index))];
  lists.set(folder.id, list);
  return list;
}
