'use client';

import * as React from 'react';
import { createStore, type Store } from '../core/store';

/** A place in the data: which value along the axis, and of which series when people chose one. */
export interface ChartPlace {
  index: number;
  series: string | null;
}

export interface CursorValue {
  place: ChartPlace | null;
  /** On the axis, in the unit of the data. Another chart may stand at a time that this one has no value for. */
  at: number | null;
  /** Who moved it. `sync` is another chart: then there is a line and no tooltip. */
  via: 'keys' | 'pointer' | 'sync';
  /** The part that people are choosing, from where they began to where they are. */
  drag: readonly [start: number, end: number] | null;
  /** The series that the pointer or the focus is on in the legend. */
  legend: string | null;
}

export type ChartCursor = Store<CursorValue>;

export const noCursor: CursorValue = { place: null, at: null, via: 'pointer', drag: null, legend: null };
export const createCursor = (): ChartCursor => createStore(noCursor);

/** The series that stands out, while the others step back. */
export const markedSeries = ({ legend, place }: CursorValue): string | null => legend ?? place?.series ?? null;

interface SyncValue {
  at: number | null;
  /** The cursor that moved it. */
  by: ChartCursor | null;
}

const SyncContext = React.createContext<Store<SyncValue> | null>(null);

/**
 * All charts in it have one crosshair, at the same time or at the same number. The charts do not draw again for it: each
 * moves its own line.
 */
export function ChartSync({ children }: { children: React.ReactNode }): React.ReactElement {
  const [store] = React.useState(() => createStore<SyncValue>({ at: null, by: null }));
  return <SyncContext value={store}>{children}</SyncContext>;
}

/** Ties the cursor of one chart to those of the others. Not for names, which another chart may not have. */
export function useSyncedCursor(cursor: ChartCursor, enabled: boolean): void {
  const sync = React.useContext(SyncContext);
  React.useEffect(() => {
    if (!sync || !enabled) return;
    const tell = cursor.subscribe(() => {
      const { at, via } = cursor.get();
      if (via === 'sync') return;
      if (at !== null) sync.set({ at, by: cursor });
      else if (sync.get().by === cursor) sync.set({ at: null, by: null });
    });
    const listen = sync.subscribe(() => {
      const { at, by } = sync.get();
      if (by !== cursor) cursor.set({ place: null, at, via: 'sync' });
    });
    return () => {
      tell();
      listen();
      if (sync.get().by === cursor) sync.set({ at: null, by: null });
    };
  }, [sync, cursor, enabled]);
}
