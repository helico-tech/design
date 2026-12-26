import * as React from 'react';

export interface PageEntry {
  /** The address, and the name in tests and screenshots. */
  id: string;
  title: string;
  description: string;
  Component: React.ComponentType;
}

/** Every app page. Tests and screenshots go through this list, so a page that is not here does not exist. */
export const pages: readonly PageEntry[] = [
  {
    id: 'departures',
    title: 'Departures',
    description: 'A ferry company watches today’s crossings. Uses every part of the app frame.',
    Component: React.lazy(() => import('./departures')),
  },
];
