/** Invented: the harbours of Veldhaven Ferries and what is on them. For things in things. */
export interface Place {
  id: string;
  name: string;
  /** Only a branch has it, also when nothing is in it. */
  children?: readonly Place[];
}

export const places: readonly Place[] = [
  {
    id: 'veldhaven',
    name: 'Veldhaven',
    children: [
      {
        id: 'terminal-1',
        name: 'Terminal 1',
        children: [
          { id: 'gate-a', name: 'Gate A' },
          { id: 'gate-b', name: 'Gate B' },
        ],
      },
      { id: 'terminal-2', name: 'Terminal 2', children: [{ id: 'gate-c', name: 'Gate C' }] },
      { id: 'workshop', name: 'Workshop' },
    ],
  },
  { id: 'sundholm', name: 'Sundholm', children: [{ id: 'quay', name: 'South quay' }] },
  { id: 'archive', name: 'Archive', children: [] },
];

/** The places after one of them moved into another, or to the top with `null`. `index` is without the one that moves. */
export function movePlace(all: readonly Place[], id: string, parent: string | null, index: number): readonly Place[] {
  let moved: Place | undefined;
  const without = (list: readonly Place[]): Place[] =>
    list.flatMap((place) => {
      if (place.id !== id) return place.children ? { ...place, children: without(place.children) } : place;
      moved = place;
      return [];
    });
  const rest = without(all);
  const add = (list: readonly Place[], owner: string | null): Place[] => {
    const next = list.map((place) => (place.children ? { ...place, children: add(place.children, place.id) } : place));
    if (owner === parent && moved) next.splice(index, 0, moved);
    return next;
  };
  return add(rest, null);
}
