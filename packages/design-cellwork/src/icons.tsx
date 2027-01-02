import type { IconName, IconSet } from '@helico-tech/ui';

/** Two cells wide on a 16 px grid. Drawn, not typed: a font may miss a character, and a screen reader never reads these. */
const fill = (d: string) => (
  <svg viewBox="0 0 16 16" fill="currentColor">
    <path d={d} fillRule="evenodd" />
  </svg>
);
const line = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="square">
    <path d={d} />
  </svg>
);

const icons: Record<IconName, React.ReactNode> = {
  back: line('M9.5 4 5.5 8l4 4'),
  forward: line('m6.5 4 4 4-4 4'),
  breadcrumbSeparator: line('M10.5 3 5.5 13'),
  check: line('m3.5 8.5 3 3 6-7'),
  checkMixed: fill('M3 7h10v2H3z'),
  clear: line('m5 5 6 6m0-6-6 6'),
  close: line('m4.5 4.5 7 7m0-7-7 7'),
  /* For dates. A designer may draw them better. */
  calendar: line('M2.75 3.75h10.5v9.5H2.75zM3 6.75h10M5.5 2.5v1M10.5 2.5v1'),
  clock: line('M8 2.9a5.1 5.1 0 1 0 0 10.2A5.1 5.1 0 0 0 8 2.9M8 5.25V8h2'),
  /* For tables and lists. */
  columns: line('M2.75 3.75h10.5v8.5H2.75zM6.25 4v8M9.75 4v8'),
  display: line('M3 5h5M12 5h1M10 3.5v3M3 11h1M8 11h5M6 9.5v3'),
  drag: fill('M5 3h2v2H5zM9 3h2v2H9zM5 7h2v2H5zM9 7h2v2H9zM5 11h2v2H5zM9 11h2v2H9z'),
  exclude: line('M8 2.9a5.1 5.1 0 1 0 0 10.2A5.1 5.1 0 0 0 8 2.9M4.6 4.6l6.8 6.8'),
  filter: line('M2.75 4.5h10.5M5 8h6M7 11.5h2'),
  pin: fill('M5 2h6v2h-1v4l2 2v1H8.75v3h-1.5v-3H4v-1l2-2V4H5z'),
  copy: line('M5.75 5.75h7.5v7.5h-7.5zM3.5 10.25H2.75v-7.5h7.5v.75'),
  danger: fill('M2 2h12v12H2zM7.1 4v5h1.8V4zm0 6.2V12h1.8v-1.8z'),
  decrease: line('M4.5 8h7'),
  increase: line('M4.5 8h7M8 4.5v7'),
  include: line('M4.5 8h7M8 4.5v7'),
  disclosure: fill('M5 3.5v9L12 8z'),
  /* Marks of one cell, so that nobody needs the colour: a disc is good, a triangle wants a look, a cross is wrong. */
  success: fill('M8 3a5 5 0 1 0 0 10A5 5 0 0 0 8 3'),
  warning: fill('M8 2 1.5 14h13zM7.2 6v4h1.6V6zm0 5v1.6h1.6V11z'),
  info: fill('M8 1.5 14.5 8 8 14.5 1.5 8zM7.2 4.8v1.6h1.6V4.8zm0 2.6v3.8h1.6V7.4z'),
  statusOk: fill('M8 3a5 5 0 1 0 0 10A5 5 0 0 0 8 3'),
  statusLate: fill('M8 2.5 2 13.5h12z'),
  statusFailed: fill('m4.6 2.8 3.4 3.4 3.4-3.4 1.8 1.8L9.8 8l3.4 3.4-1.8 1.8L8 9.8l-3.4 3.4-1.8-1.8L6.2 8 2.8 4.6z'),
  statusOff: line('M8 2.8 13.2 8 8 13.2 2.8 8z'),
  statusBacklog: fill(
    'M3 3h2.5v1.5h-1V5.5H3zM10.5 3H13v2.5h-1.5v-1h-1zM3 10.5h1.5v1h1V13H3zM11.5 10.5H13V13h-2.5v-1.5h1z',
  ),
  statusTodo: line('M3.75 3.75h8.5v8.5h-8.5z'),
  statusActive: fill('M4 2.5v11L13 8z'),
  statusReview: fill('M3 3h10v10H3zM4.5 4.5v7h7v-7zM6.5 6.5h3v3h-3z'),
  statusDone: line('m3 8.5 3.5 3.5L13 4.5'),
  /* No cross: that is what failed. */
  statusCancelled: line('M8 2.9a5.1 5.1 0 1 0 0 10.2A5.1 5.1 0 0 0 8 2.9M4.6 11.4l6.8-6.8'),
  sort: fill('M8 2.5 11.5 7h-7zM4.5 9h7L8 13.5z'),
  sortAscending: fill('M8 4.5 12.5 11h-9z'),
  sortDescending: fill('M3.5 5h9L8 11.5z'),
  external: line('M5 5h6v6M11 5l-6.5 6.5'),
  empty: line('M2.75 3.75h10.5v8.5H2.75zM3 9h3v1.5h4V9h3'),
  edit: line('M3 13v-2.5l7.5-7.5L13 5.5 5.5 13zM9 4.5 11.5 7'),
  show: line('M1.75 8 4.5 4.75h7L14.25 8l-2.75 3.25h-7zM7.25 7.25h1.5v1.5h-1.5z'),
  hide: line('M1.75 8 4.5 4.75h7L14.25 8l-2.75 3.25h-7zM3 13.25 13 2.75'),
  renew: line('M12.75 7V3.5M12.75 6.5h-3M12.5 6.25a5 5 0 1 0 .25 3'),
  noAccess: fill('M4.5 7V5a3.5 3.5 0 0 1 7 0v2H13v7H3V7zM6 7h4V5a2 2 0 0 0-4 0z'),
  picture: line('M2.75 3.75h10.5v8.5H2.75zM3.5 11.5 6.5 8l2 2.25L10 8.75l2.75 2.75M10.5 6.25h.01'),
  scrollDown: fill('M3.5 5h9L8 12z'),
  scrollUp: fill('M3.5 11h9L8 4z'),
  selectArrow: fill('M3.5 5h9L8 12z'),
  chart: line('M2.75 2.5v10.75H13.5M5 10.5V9h2.5V6.5H10V4.25h3'),
  table: line('M2.75 3.25h10.5v9.5H2.75zM3 6.5h10M3 9.5h10M7.5 6.5v6'),
  grip: fill('M5 2.5h2v2H5zM9 2.5h2v2H9zM5 7h2v2H5zM9 7h2v2H9zM5 11.5h2v2H5zM9 11.5h2v2H9z'),
  trendDown: line('m3 4.5 4 4 1.75-1.75L13 11M13 7v4H9'),
  trendUp: line('m3 11.5 4-4 1.75 1.75L13 5M13 9V5H9'),
  menu: line('M3 4h10M3 8h10M3 12h10'),
  search: line('M7 3.25a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5M10 10l3 3'),
  sidebar: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path d="M2.75 3.75h10.5v8.5H2.75z" />
      <path d="M3 4h3.5v8H3z" fill="currentColor" stroke="none" />
    </svg>
  ),
  inspector: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path d="M2.75 3.75h10.5v8.5H2.75z" />
      <path d="M9.5 4H13v8H9.5z" fill="currentColor" stroke="none" />
    </svg>
  ),
  more: fill('M2 6.5h3v3H2zM6.5 6.5h3v3h-3zM11 6.5h3v3h-3z'),
  overflow: fill('M2 6.5h3v3H2zM6.5 6.5h3v3h-3zM11 6.5h3v3h-3z'),
  /* Eight blocks in a ring. The design turns it in eight steps, so it jumps from place to place as in a terminal. */
  spinner: (
    <svg viewBox="0 0 16 16" fill="currentColor">
      <path d="M7 1h2v3H7z" />
      <path d="M11.2 3.4l1.4 1.4-1.8 1.8-1.4-1.4z" opacity=".25" />
      <path d="M12 7h3v2h-3z" opacity=".25" />
      <path d="M10.8 9.4l1.8 1.8-1.4 1.4-1.8-1.8z" opacity=".25" />
      <path d="M7 12h2v3H7z" opacity=".25" />
      <path d="M5.2 9.4l1.4 1.4-1.8 1.8-1.4-1.4z" opacity=".5" />
      <path d="M1 7h3v2H1z" opacity=".7" />
      <path d="M4.8 3.4l1.8 1.8-1.4 1.4-1.8-1.8z" opacity=".85" />
    </svg>
  ),
};
export const cellworkIcons: IconSet = icons;
