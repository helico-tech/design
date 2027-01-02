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
    id: 'blog',
    title: 'Stories',
    description: 'The blog of the ferry company: one large story, 35 smaller ones, topics and pages.',
    Component: React.lazy(() => import('./blog')),
  },
  {
    id: 'article',
    title: 'Why the 07:10 to Skarholm left early',
    description: 'A long story to read, with pictures, a table, code and notes. J and K go from heading to heading.',
    Component: React.lazy(() => import('./article')),
  },
  {
    id: 'browse',
    title: 'Archive',
    description:
      'Search in 5,000 crossings and stories: eight filters, one with 300 ships, marks in the text, and everything in the address.',
    Component: React.lazy(() => import('./browse')),
  },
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
    id: 'back-office',
    title: 'Customers',
    description:
      'The back office: 5,000 customers in 24 columns. Find who pays late, block or delete many at once, and pay a crossing back.',
    Component: React.lazy(() => import('./back-office')),
  },
  {
    id: 'mail',
    title: 'Mail',
    description: '50,000 messages of the harbour office in 40 mailboxes. Archive with the keys, move mailboxes, undo.',
    Component: React.lazy(() => import('./mail')),
  },
  {
    id: 'files',
    title: 'Files',
    description:
      'Browse 25,000 ship drawings and inspection photos. Choose files across views, preview them and retry failed uploads.',
    Component: React.lazy(() => import('./files')),
  },
  {
    id: 'analytics',
    title: 'Sales and delays',
    description:
      'Ninety days of tickets and crossings on 14 routes: five numbers, 15 panels with one crosshair, and every filter in the address.',
    Component: React.lazy(() => import('./analytics')),
  },
  {
    id: 'observability',
    title: 'Services',
    description:
      'The night shift watches 40 services: 24 charts that go on live, a release that made things slow, and a log of 100,000 lines.',
    Component: React.lazy(() => import('./observability')),
  },
  {
    id: 'sign-in',
    title: 'Sign in',
    description:
      'The door of the ferry company. Enter as ines.achterberg@veldhaven.example with the password zilvermeeuw-1905 and the code 482 913, or try to break in.',
    Component: React.lazy(() => import('./sign-in')),
  },
  {
    id: 'registration',
    title: 'Registration',
    description: 'Register up to 20 people for Strait Forum 2027, choose a workshop, and review the booking.',
    Component: React.lazy(() => import('./registration')),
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
