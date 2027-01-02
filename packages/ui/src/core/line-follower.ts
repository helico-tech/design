import * as React from 'react';

/** `next` and `previous` are in the order in which people read. The arrows are those of the list, so in a grid they go a row. */
export type LineStep = 'ArrowDown' | 'ArrowUp' | 'next' | 'previous';
type Accepts = (key: string) => boolean;

/** What `useLineFocus` lets others do with its lines. The same object as long as the list is there. */
export interface FollowedLines {
  /** Of the line where the keys are. */
  key: () => string | undefined;
  element: () => HTMLElement | undefined;
  /** From the line with this key, over lines that are not accepted, such as the name of a group. */
  canGo: (step: LineStep, from: string, accepts: Accepts) => boolean;
  /**
   * As if people pressed the key in the list, so the choice goes along. The focus stays where it is. Gives the key of the line
   * that it went to.
   */
  go: (step: LineStep, from: string, accepts: Accepts) => string | undefined;
}

/** What shows more about the line where the keys are, such as `QuickLook`. */
export interface LineFollower {
  connect: (lines: FollowedLines) => () => void;
  /** The focus came into this line. */
  onFocus: (lines: FollowedLines, key: string) => void;
  /** The keys are at another line, or that line has others around it. */
  onPlace: (lines: FollowedLines) => void;
  /** Before the list does something with it. `true` when that is not needed any more. */
  onKey: (event: React.KeyboardEvent, lines: FollowedLines) => boolean;
}

/** Around the lists that it follows: each of them with `useLineFocus`, so they need nothing of their own for it. */
export const LineFollowerContext = React.createContext<LineFollower | null>(null);
