import type { IconName, IconSet } from './icon-names';

type Shape =
  | readonly ['circle', { cx: number; cy: number; r: number }]
  | readonly ['path', string]
  | readonly ['rect', { x: number; y: number; width: number; height: number; rx: number }];

/** Geometry from Lucide 1.96.0 on a 24 px grid (ISC, see THIRD_PARTY_NOTICES.md). */
const lucide: Record<IconName, readonly Shape[]> = {
  back: [['path', 'm15 18-6-6 6-6']],
  breadcrumbSeparator: [['path', 'm9 18 6-6-6-6']],
  check: [['path', 'M20 6 9 17l-5-5']],
  checkMixed: [['path', 'M5 12h14']],
  clear: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', 'm15 9-6 6'],
    ['path', 'm9 9 6 6'],
  ],
  close: [
    ['path', 'M18 6 6 18'],
    ['path', 'm6 6 12 12'],
  ],
  danger: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', 'M12 8v4'],
    ['path', 'M12 16h.01'],
  ],
  decrease: [['path', 'M5 12h14']],
  disclosure: [['path', 'm9 18 6-6-6-6']],
  forward: [['path', 'm9 18 6-6-6-6']],
  increase: [
    ['path', 'M5 12h14'],
    ['path', 'M12 5v14'],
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
  scrollDown: [['path', 'm6 9 6 6 6-6']],
  scrollUp: [['path', 'm18 15-6-6-6 6']],
  search: [
    ['path', 'm21 21-4.34-4.34'],
    ['circle', { cx: 11, cy: 11, r: 8 }],
  ],
  selectArrow: [['path', 'm6 9 6 6 6-6']],
  sidebar: [
    ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 2 }],
    ['path', 'M9 3v18'],
  ],
  spinner: [['path', 'M21 12a9 9 0 1 1-6.219-8.56']],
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
        if (shape[0] === 'circle') return <circle key={shape[1].cx} {...shape[1]} />;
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
