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
  danger: fill('M2 2h12v12H2zM7.1 4v5h1.8V4zm0 6.2V12h1.8v-1.8z'),
  decrease: line('M4.5 8h7'),
  increase: line('M4.5 8h7M8 4.5v7'),
  disclosure: fill('M5 3.5v9L12 8z'),
  scrollDown: fill('M3.5 5h9L8 12z'),
  scrollUp: fill('M3.5 11h9L8 4z'),
  selectArrow: fill('M3.5 5h9L8 12z'),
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
