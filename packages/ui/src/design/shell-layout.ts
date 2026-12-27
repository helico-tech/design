import type { ControlSize } from '../core/control-size';

/** Everything that `AppShell` can show around the content. The app supplies the content of a part, never its place. */
export const shellParts = [
  'account',
  'actions',
  'brand',
  'breadcrumbs',
  'history',
  'inspectorToggle',
  'search',
  'sidebarToggle',
  'title',
  'viewActions',
  'views',
] as const;
export type ShellPart = (typeof shellParts)[number];

/**
 * The only parts that a design may leave out: the browser, the title or the drawer does their work. Every other part is a
 * function of the app, and a design never takes one away.
 */
export const omittableParts = ['brand', 'breadcrumbs', 'history'] as const;
export type OmittablePart = (typeof omittableParts)[number];

/**
 * `icon`: every action shows its icon with a tooltip. `label`: every action shows its name. `primaryLabel`: only the main
 * action shows its name, between the icons of the others.
 */
export type ToolbarDisplay = 'icon' | 'label' | 'primaryLabel';

export const shellRegions = [
  /** Across the full width, above the sidebar. */
  'topBar',
  /** On top of the sidebar, in line with `contentBar`. */
  'sidebarBar',
  'sidebarFooter',
  /** Next to the sidebar, above content and inspector. Does not scroll. */
  'contentBar',
  /** First thing inside the scrolling content. */
  'pageHeader',
  /** Below the content. Does not scroll. */
  'contentFooter',
] as const;
export type ShellRegionName = (typeof shellRegions)[number];

export interface ShellRow {
  start?: readonly ShellPart[];
  center?: readonly ShellPart[];
  end?: readonly ShellPart[];
}

export interface ShellRegion {
  rows: readonly ShellRow[];
  controlSize: ControlSize;
  toolbarDisplay: ToolbarDisplay;
}

/** Where each part goes. A part is placed once, or named in `omit`, so that nothing disappears by accident. */
export type ShellLayout = Partial<Record<ShellRegionName, ShellRegion>> & { omit: readonly OmittablePart[] };

const sides = ['start', 'center', 'end'] as const;
const partsOf = (region: ShellRegion | undefined): ShellPart[] =>
  region?.rows.flatMap((row) => sides.flatMap((side) => row[side] ?? [])) ?? [];

/**
 * When a layout is used. `regular`: wide, with the sidebar. `narrow`: the sidebar is a drawer. `closed`: wide, and there is
 * no sidebar to see.
 */
export type ShellSituation = 'closed' | 'narrow' | 'regular';

/** Regions that are not drawn, so a part in them would be gone. The foot of the sidebar is also in its drawer. */
const regionsWithoutPlace: Record<ShellSituation, readonly ShellRegionName[]> = {
  regular: [],
  narrow: ['sidebarBar'],
  closed: ['sidebarBar', 'sidebarFooter'],
};

const canOmit = (part: ShellPart): boolean => (omittableParts as readonly string[]).includes(part);

/** Returns one message per mistake. Empty when the layout is complete. */
export function checkShellLayout(layout: ShellLayout, situation: ShellSituation): string[] {
  const problems: string[] = [];
  for (const part of layout.omit) if (!canOmit(part)) problems.push(`"${part}" cannot be left out`);
  for (const region of regionsWithoutPlace[situation]) {
    if (layout[region]) problems.push(`"${region}" is not on the screen here, so its parts would be lost`);
  }
  const placed: ShellPart[] = [...layout.omit, ...shellRegions.flatMap((region) => partsOf(layout[region]))];
  for (const part of shellParts) {
    const count = placed.filter((name) => name === part).length;
    if (count === 0) problems.push(`"${part}" has no place: put it in a region${canOmit(part) ? ' or in omit' : ''}`);
    if (count > 1) problems.push(`"${part}" is placed ${count} times`);
  }
  return problems;
}

/** They can be small, and none of them is the name of the page. */
const roomyParts: ReadonlySet<ShellPart> = new Set(['brand', 'inspectorToggle', 'search', 'sidebarToggle']);

/**
 * The layout while there is no sidebar to see, made from the one that has it: what stood on the sidebar moves beside the
 * title, in the first row of the bar. On a narrow screen the title would have no room left, so there it stands beside the search or the brand, or gets a row below.
 */
export function withoutSidebar(layout: ShellLayout, situation: ShellSituation): ShellLayout {
  const { sidebarBar, sidebarFooter, ...others } = layout;
  const [first, last] = [partsOf(sidebarBar), partsOf(sidebarFooter)];
  const model = sidebarBar ?? sidebarFooter;
  if (!model || first.length + last.length === 0) return others;
  const name = others.contentBar || !others.topBar ? 'contentBar' : 'topBar';
  const target = others[name] ?? { ...model, rows: [] };
  if (situation === 'narrow') {
    const lowest = target.rows.at(-1);
    // Beside a search or the brand there is room for a name. In a row of its own it would stand alone.
    if (
      lowest &&
      first.length === 0 &&
      Object.values(lowest)
        .flat()
        .every((part) => roomyParts.has(part))
    ) {
      const joined: ShellRow = { ...lowest, end: [...(lowest.end ?? []), ...last] };
      return { ...others, [name]: { ...target, rows: [...target.rows.slice(0, -1), joined] } };
    }
    const own: ShellRow = { ...(first.length > 0 && { start: first }), ...(last.length > 0 && { end: last }) };
    return { ...others, [name]: { ...target, rows: [...target.rows, own] } };
  }
  const [row = {}, ...rows] = target.rows;
  const joined: ShellRow = { ...row, start: [...first, ...(row.start ?? [])], end: [...(row.end ?? []), ...last] };
  return { ...others, [name]: { ...target, rows: [joined, ...rows] } };
}
