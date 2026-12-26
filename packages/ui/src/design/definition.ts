import type { IconSet } from '../icons/icon-names';
import { checkShellLayout, type ShellLayout } from './shell-layout';

export const densities = ['compact', 'regular', 'relaxed'] as const;
export type Density = (typeof densities)[number];

/**
 * Differences that CSS on slots cannot make. Every key is required, so TypeScript finds a gap in a design.
 * Add a key only after tokens and CSS were tried, and never to change what a component does.
 */
export interface DesignOptions {
  /** Default only. An app can set another density. */
  density: Density;
  select: {
    /** Mac pop-up button: the list opens over the trigger with the current item on it. Otherwise it opens below. */
    overlapTrigger: boolean;
  };
  dialog: {
    presentation: 'center' | 'sheet';
    /** A close button in the corner. A Mac sheet has none and is closed with its own buttons. */
    closeButton: boolean;
  };
  tooltip: {
    /** Milliseconds before the first tooltip. Neighbours follow at once. */
    delay: number;
    /** Distance to the control in pixels. */
    offset: number;
  };
  formSection: {
    /** `horizontal` puts label and control on one line, as in Mac settings. */
    fieldOrientation: 'horizontal' | 'vertical';
  };
  appShell: {
    regular: ShellLayout;
    /** Below 700 px, when the sidebar is a drawer. */
    narrow: ShellLayout;
    /**
     * Wide, and there is no sidebar to see: it is closed without a strip of icons, or the page has none. `null` takes
     * `regular` and puts the parts of the sidebar beside the title.
     */
    closed: ShellLayout | null;
    /**
     * `parents`: the path stops before the current page, because the title right next to it says that name. `full`: the
     * path stands far from the title and names the current page too.
     */
    breadcrumbs: 'full' | 'parents';
    /** What stays of a closed sidebar: nothing, or a strip of icons. */
    collapsedSidebar: 'hidden' | 'rail';
    /** Limits in pixels for dragging the pane edge. The default width is the token `sidebar-width`. */
    sidebarRange: readonly [min: number, max: number];
    inspectorRange: readonly [min: number, max: number];
  };
}

export interface DesignDefinition {
  /** Value of `data-design`, and the name in every CSS selector of the design. */
  id: string;
  /** For people, for example in a design picker. */
  name: string;
  icons: IconSet;
  options: DesignOptions;
  /** Private switches of a design, written on every scope element next to `data-design`. */
  attributes?: Readonly<Record<`data-${string}`, string>>;
}

/** Checks at import time what types cannot: that every shell layout has one place on the screen for every part. */
export function defineDesign(design: DesignDefinition): DesignDefinition {
  const { regular, narrow, closed } = design.options.appShell;
  const problems = [
    ...checkShellLayout(regular, 'regular').map((problem) => `appShell.regular: ${problem}`),
    ...checkShellLayout(narrow, 'narrow').map((problem) => `appShell.narrow: ${problem}`),
    ...(closed ? checkShellLayout(closed, 'closed').map((problem) => `appShell.closed: ${problem}`) : []),
  ];
  if (problems.length > 0) throw new Error(`Design "${design.id}" is not complete.\n${problems.join('\n')}`);
  return design;
}
