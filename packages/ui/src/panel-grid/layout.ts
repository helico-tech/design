/** Where a panel stands, in columns and rows from 0. */
export interface PanelPlace {
  /** The `id` of its `Panel`. */
  id: string;
  column: number;
  row: number;
  width: number;
  height: number;
}

export type PanelStep = 'down' | 'left' | 'lower' | 'narrower' | 'right' | 'taller' | 'up' | 'wider';

const overlaps = (one: PanelPlace, other: PanelPlace): boolean =>
  one.column < other.column + other.width &&
  other.column < one.column + one.width &&
  one.row < other.row + other.height &&
  other.row < one.row + one.height;

/** In the order that people read them. The one that moves comes before what stands at the same place. */
export const inOrder = (layout: readonly PanelPlace[], moved?: string): PanelPlace[] =>
  layout.toSorted(
    (one, other) =>
      one.row - other.row || Number(other.id === moved) - Number(one.id === moved) || one.column - other.column,
  );

const clamp = (value: number, least: number, most: number): number =>
  Math.min(most, Math.max(least, Math.round(value)));

/**
 * Makes a layout right again: nothing on something else, nothing outside the columns, and no empty rows above a panel. What
 * is in the way of the panel that `moved` goes down.
 */
export function settleLayout(layout: readonly PanelPlace[], columns: number, moved?: string): PanelPlace[] {
  const done: PanelPlace[] = [];
  for (const place of inOrder(layout, moved)) {
    const width = clamp(place.width, 1, columns);
    const next = {
      ...place,
      width,
      height: Math.max(1, Math.round(place.height)),
      column: clamp(place.column, 0, columns - width),
      row: Math.max(0, Math.round(place.row)),
    };
    const isFree = (row: number): boolean => !done.some((other) => overlaps({ ...next, row }, other));
    while (!isFree(next.row)) next.row += 1;
    while (next.row > 0 && isFree(next.row - 1)) next.row -= 1;
    done.push(next);
  }
  // The app keeps the order of its list, so that it sees only what changed.
  const byId = new Map(done.map((place) => [place.id, place]));
  return layout.map(({ id }) => byId.get(id)!);
}

/** Changes one panel, and lets the others make room. */
export function placePanel(
  layout: readonly PanelPlace[],
  id: string,
  change: Partial<Omit<PanelPlace, 'id'>>,
  columns: number,
): PanelPlace[] {
  return settleLayout(
    layout.map((place) => {
      if (place.id !== id) return place;
      const next = { ...place, ...change };
      // A panel at the edge stops there. It does not go back to the left to have room.
      if (change.width !== undefined) next.width = clamp(change.width, 1, columns - place.column);
      return next;
    }),
    columns,
    id,
  );
}

export const sameLayout = (one: readonly PanelPlace[], other: readonly PanelPlace[]): boolean =>
  one.length === other.length &&
  one.every((place, index) => {
    const twin = other[index]!;
    return (
      place.id === twin.id &&
      place.column === twin.column &&
      place.row === twin.row &&
      place.width === twin.width &&
      place.height === twin.height
    );
  });

/** One press of a key, or one action of the menu. The same list when it cannot go further. */
export function stepPanel(
  layout: readonly PanelPlace[],
  id: string,
  step: PanelStep,
  columns: number,
): readonly PanelPlace[] {
  const place = layout.find((one) => one.id === id);
  if (!place) return layout;
  const { column, row, width, height } = place;
  const isSame = (next: readonly PanelPlace[]): boolean => sameLayout(next, layout);
  if (step === 'up' || step === 'down') {
    // Below lies a panel that is several rows high. One row further changes nothing, so it goes on until it does.
    const end = Math.max(...layout.map((one) => one.row + one.height));
    for (let to = row; to >= 0 && to <= end; to += step === 'down' ? 1 : -1) {
      const next = placePanel(layout, id, { row: to }, columns);
      if (!isSame(next)) return next;
    }
    return layout;
  }
  const changes = {
    left: { column: column - 1 },
    right: { column: column + 1 },
    narrower: { width: width - 1 },
    wider: { width: width + 1 },
    lower: { height: height - 1 },
    taller: { height: height + 1 },
  };
  const next = placePanel(layout, id, changes[step], columns);
  return isSame(next) ? layout : next;
}
