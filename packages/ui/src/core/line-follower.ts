import * as React from 'react';

/** `next` and `previous` are in the order in which people read. The arrows are those of the list, so in a grid they go a row. */
export type LineStep = 'ArrowDown' | 'ArrowUp' | 'next' | 'previous';
/** Whether the thing in a line can be shown. */
type Accepts = (thing: unknown) => boolean;

/** What `useLineFocus` lets others do with its lines. The same object as long as the list is there. */
export interface FollowedLines {
  /** Of the line where the keys are. */
  key: () => string | undefined;
  /** What the app gave the list for the line with this key. `undefined` when people cannot open it, or when it is not there. */
  thing: (key: string) => unknown;
  /** The line where the keys are, and the list itself when there is none. */
  element: () => HTMLElement | null;
  /**
   * The key of the line that a step goes to, over those that are not accepted, such as the name of a group. `undefined` at the
   * end. It changes nothing.
   */
  beside: (step: LineStep, from: string, accepts: Accepts) => string | undefined;
  /**
   * The keys go on from that line, and it comes in sight. The focus stays where it is. With `chooses` the choice goes along as
   * it does for the keys of the list.
   */
  goTo: (key: string, chooses: boolean) => void;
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

/** Around the lists that it follows. They say with `thingAt` of `useLineFocus` what is in their lines. */
export const LineFollowerContext = React.createContext<LineFollower | null>(null);
