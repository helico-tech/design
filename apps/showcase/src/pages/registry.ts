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
  {
    id: 'fleet',
    title: 'Fleet',
    description:
      'All 84 ships of the ferry company: where they are, how full, who is late. Search, filter, sort and open one.',
    Component: React.lazy(() => import('./fleet')),
  },
  {
    id: 'sign-in',
    title: 'Sign in',
    description:
      'The door of the ferry company. Enter as ines.achterberg@veldhaven.example with the password zilvermeeuw-1905 and the code 482 913, or try to break in.',
    Component: React.lazy(() => import('./sign-in')),
  },
  {
    id: 'todo',
    title: 'To-do',
    description: 'Ines plans the winter. A list that people edit in place, without a mouse if they like.',
    Component: React.lazy(() => import('./todo')),
  },
  {
    id: 'settings',
    title: 'Settings',
    description:
      'Sixty settings of the ferry company: some work at once, some wait for a button, some are not yours to change.',
    Component: React.lazy(() => import('./settings')),
  },
];
