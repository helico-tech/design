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
] as const;
export type ShellPart = (typeof shellParts)[number];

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
  /** Whether `ToolbarButton` shows its icon with a tooltip, or its text. */
  toolbarDisplay: 'icon' | 'label';
}

/** Where each part goes. A part is placed once, or named in `omit`, so that nothing disappears by accident. */
export type ShellLayout = Partial<Record<ShellRegionName, ShellRegion>> & { omit: readonly ShellPart[] };

const sides = ['start', 'center', 'end'] as const;

/** Returns one message per mistake. Empty when the layout is complete. */
export function checkShellLayout(layout: ShellLayout): string[] {
  const placed: ShellPart[] = [...layout.omit];
  for (const region of shellRegions) {
    for (const row of layout[region]?.rows ?? []) {
      for (const side of sides) placed.push(...(row[side] ?? []));
    }
  }
  return shellParts.flatMap((part) => {
    const count = placed.filter((name) => name === part).length;
    if (count === 0) return [`"${part}" has no place: put it in a region or in omit`];
    if (count > 1) return [`"${part}" is placed ${count} times`];
    return [];
  });
}
