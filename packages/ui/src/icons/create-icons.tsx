import type { IconName, IconSet } from './icon-names';

type Shape =
  | readonly ['circle', { cx: number; cy: number; r: number }]
  | readonly ['path', string]
  | readonly ['rect', { x: number; y: number; width: number; height: number; rx: number }];

/** Geometry from Lucide 1.96.0 on a 24 px grid (ISC, see THIRD_PARTY_NOTICES.md). */
const lucide: Record<IconName, readonly Shape[]> = {
  back: [['path', 'm15 18-6-6 6-6']],
  breadcrumbSeparator: [['path', 'm9 18 6-6-6-6']],
  calendar: [
    ['path', 'M8 2v4'],
    ['path', 'M16 2v4'],
    ['rect', { x: 3, y: 4, width: 18, height: 18, rx: 2 }],
    ['path', 'M3 10h18'],
  ],
  chart: [
    ['path', 'M3 3v16a2 2 0 0 0 2 2h16'],
    ['path', 'm19 9-5 5-4-4-3 3'],
  ],
  check: [['path', 'M20 6 9 17l-5-5']],
  checkMixed: [['path', 'M5 12h14']],
  clear: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', 'm15 9-6 6'],
    ['path', 'm9 9 6 6'],
  ],
  clock: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', 'M12 6v6l4 2'],
  ],
  close: [
    ['path', 'M18 6 6 18'],
    ['path', 'm6 6 12 12'],
  ],
  columns: [
    ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 2 }],
    ['path', 'M9 3v18'],
    ['path', 'M15 3v18'],
  ],
  copy: [
    ['rect', { x: 8, y: 8, width: 14, height: 14, rx: 2 }],
    ['path', 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'],
  ],
  danger: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', 'M12 8v4'],
    ['path', 'M12 16h.01'],
  ],
  decrease: [['path', 'M5 12h14']],
  disclosure: [['path', 'm9 18 6-6-6-6']],
  display: [
    ['path', 'M10 5H3'],
    ['path', 'M12 19H3'],
    ['path', 'M14 3v4'],
    ['path', 'M16 17v4'],
    ['path', 'M21 12h-9'],
    ['path', 'M21 19h-5'],
    ['path', 'M21 5h-7'],
    ['path', 'M8 10v4'],
    ['path', 'M8 12H3'],
  ],
  drag: [
    ['circle', { cx: 9, cy: 12, r: 1 }],
    ['circle', { cx: 9, cy: 5, r: 1 }],
    ['circle', { cx: 9, cy: 19, r: 1 }],
    ['circle', { cx: 15, cy: 12, r: 1 }],
    ['circle', { cx: 15, cy: 5, r: 1 }],
    ['circle', { cx: 15, cy: 19, r: 1 }],
  ],
  empty: [
    ['path', 'M22 12 16 12 14 15 10 15 8 12 2 12'],
    [
      'path',
      'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11',
    ],
  ],
  exclude: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', 'M4.929 4.929 19.07 19.071'],
  ],
  edit: [
    [
      'path',
      'M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z',
    ],
    ['path', 'm15 5 4 4'],
  ],
  external: [
    ['path', 'M7 7h10v10'],
    ['path', 'M7 17 17 7'],
  ],
  filter: [
    ['path', 'M2 5h20'],
    ['path', 'M6 12h12'],
    ['path', 'M9 19h6'],
  ],
  forward: [['path', 'm9 18 6-6-6-6']],
  grip: [
    ['circle', { cx: 9, cy: 5, r: 1 }],
    ['circle', { cx: 9, cy: 12, r: 1 }],
    ['circle', { cx: 9, cy: 19, r: 1 }],
    ['circle', { cx: 15, cy: 5, r: 1 }],
    ['circle', { cx: 15, cy: 12, r: 1 }],
    ['circle', { cx: 15, cy: 19, r: 1 }],
  ],
  hide: [
    ['path', 'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49'],
    ['path', 'M14.084 14.158a3 3 0 0 1-4.242-4.242'],
    ['path', 'M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143'],
    ['path', 'm2 2 20 20'],
  ],
  include: [
    ['path', 'M5 12h14'],
    ['path', 'M12 5v14'],
  ],
  increase: [
    ['path', 'M5 12h14'],
    ['path', 'M12 5v14'],
  ],
  info: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', 'M12 16v-4'],
    ['path', 'M12 8h.01'],
  ],
  inspector: [
    ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 2 }],
    ['path', 'M15 3v18'],
  ],
  menu: [
    ['path', 'M4 5h16'],
    ['path', 'M4 12h16'],
    ['path', 'M4 19h16'],
  ],
  more: [
    ['circle', { cx: 12, cy: 12, r: 1 }],
    ['circle', { cx: 19, cy: 12, r: 1 }],
    ['circle', { cx: 5, cy: 12, r: 1 }],
  ],
  noAccess: [
    ['rect', { x: 3, y: 11, width: 18, height: 11, rx: 2 }],
    ['path', 'M7 11V7a5 5 0 0 1 10 0v4'],
  ],
  overflow: [
    ['circle', { cx: 12, cy: 12, r: 1 }],
    ['circle', { cx: 19, cy: 12, r: 1 }],
    ['circle', { cx: 5, cy: 12, r: 1 }],
  ],
  picture: [
    ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 2 }],
    ['circle', { cx: 9, cy: 9, r: 2 }],
    ['path', 'm21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'],
  ],
  pin: [
    ['path', 'M12 17v5'],
    [
      'path',
      'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z',
    ],
  ],
  renew: [
    ['path', 'M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8'],
    ['path', 'M21 3v5h-5'],
    ['path', 'M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16'],
    ['path', 'M8 16H3v5'],
  ],
  scrollDown: [['path', 'm6 9 6 6 6-6']],
  scrollUp: [['path', 'm18 15-6-6-6 6']],
  search: [
    ['path', 'm21 21-4.34-4.34'],
    ['circle', { cx: 11, cy: 11, r: 8 }],
  ],
  selectArrow: [['path', 'm6 9 6 6 6-6']],
  show: [
    ['path', 'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0'],
    ['circle', { cx: 12, cy: 12, r: 3 }],
  ],
  sidebar: [
    ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 2 }],
    ['path', 'M9 3v18'],
  ],
  sort: [
    ['path', 'm7 15 5 5 5-5'],
    ['path', 'm7 9 5-5 5 5'],
  ],
  sortAscending: [
    ['path', 'm5 12 7-7 7 7'],
    ['path', 'M12 19V5'],
  ],
  sortDescending: [
    ['path', 'M12 5v14'],
    ['path', 'm19 12-7 7-7-7'],
  ],
  spinner: [['path', 'M21 12a9 9 0 1 1-6.219-8.56']],
  statusActive: [
    ['path', 'M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z'],
    ['circle', { cx: 12, cy: 12, r: 10 }],
  ],
  statusBacklog: [
    ['path', 'M10.1 2.182a10 10 0 0 1 3.8 0'],
    ['path', 'M13.9 21.818a10 10 0 0 1-3.8 0'],
    ['path', 'M17.609 3.721a10 10 0 0 1 2.69 2.7'],
    ['path', 'M2.182 13.9a10 10 0 0 1 0-3.8'],
    ['path', 'M20.279 17.609a10 10 0 0 1-2.7 2.69'],
    ['path', 'M21.818 10.1a10 10 0 0 1 0 3.8'],
    ['path', 'M3.721 6.391a10 10 0 0 1 2.7-2.69'],
    ['path', 'M6.391 20.279a10 10 0 0 1-2.69-2.7'],
  ],
  statusCancelled: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', 'M4.929 4.929 19.07 19.071'],
  ],
  statusDone: [
    ['path', 'M18 6 7 17l-5-5'],
    ['path', 'm22 10-7.5 7.5L13 16'],
  ],
  statusFailed: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', 'm15 9-6 6'],
    ['path', 'm9 9 6 6'],
  ],
  statusLate: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', 'M12 6v6l4 2'],
  ],
  statusOff: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', 'M8 12h8'],
  ],
  statusOk: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', 'm16 9-5.5 5.5L8 12'],
  ],
  statusReview: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', 'M17 12h.01'],
    ['path', 'M12 12h.01'],
    ['path', 'M7 12h.01'],
  ],
  statusTodo: [['circle', { cx: 12, cy: 12, r: 10 }]],
  success: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', 'm16 9-5.5 5.5L8 12'],
  ],
  table: [
    ['path', 'M12 3v18'],
    ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 2 }],
    ['path', 'M3 9h18'],
    ['path', 'M3 15h18'],
  ],
  trendDown: [
    ['path', 'M16 17h6v-6'],
    ['path', 'm22 17-8.5-8.5-5 5L2 7'],
  ],
  trendUp: [
    ['path', 'M16 7h6v6'],
    ['path', 'm22 7-8.5 8.5-5-5L2 17'],
  ],
  warning: [
    ['path', 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3'],
    ['path', 'M12 9v4'],
    ['path', 'M12 17h.01'],
  ],
};

function draw(shapes: readonly Shape[], strokeWidth: number): React.ReactNode {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {shapes.map((shape) => {
        if (shape[0] === 'path') return <path key={shape[1]} d={shape[1]} />;
        if (shape[0] === 'circle') return <circle key={`${shape[1].cx} ${shape[1].cy}`} {...shape[1]} />;
        return <rect key="rect" {...shape[1]} />;
      })}
    </svg>
  );
}

export interface CreateIconsOptions {
  /** On the 24 px grid. An icon shown at 16 px gets two thirds of it. */
  strokeWidth: number;
  /** Glyphs that this design draws in its own way. */
  overrides?: Partial<IconSet>;
}

/** A complete icon set for a design, so that a new design only draws what it wants to be different. */
export function createIcons({ strokeWidth, overrides }: CreateIconsOptions): IconSet {
  const names = Object.keys(lucide) as IconName[];
  const icons = names.map((name): [IconName, React.ReactNode] => [name, draw(lucide[name], strokeWidth)]);
  return { ...(Object.fromEntries(icons) as Record<IconName, React.ReactNode>), ...overrides };
}
