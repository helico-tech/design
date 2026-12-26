import * as React from 'react';
import type { ButtonTone } from '../button/button';

export type ToolbarDisplay = 'icon' | 'label';

/** Set by `AppShell` for each region, because the same actions are icons in a Mac toolbar and words in a page header. */
export const ToolbarDisplayContext: React.Context<ToolbarDisplay> = React.createContext<ToolbarDisplay>('icon');

/** What a `ToolbarButton` needs to be a row in the menu "More" as well. */
export interface ToolbarAction {
  name: string;
  primary: boolean;
  icon?: React.ReactNode;
  tone?: ButtonTone;
  pressed?: boolean;
  disabled: boolean;
  shortcut?: string;
  /** Actions of one `ToolbarGroup` stay together. */
  group?: string;
  onClick?: (event: React.MouseEvent) => void;
}

/** The actions of one toolbar by id. A store and not state: only the open menu has to draw again when one changes. */
export interface ToolbarActions {
  get: (id: string) => ToolbarAction | undefined;
  set: (id: string, action: ToolbarAction | null) => void;
  subscribe: (listener: () => void) => () => void;
  version: () => number;
  /** Changes when the toolbar must look again at what fits. */
  layoutKey: () => string;
}

export function createToolbarActions(): ToolbarActions {
  const actions = new Map<string, ToolbarAction>();
  const listeners = new Set<() => void>();
  let version = 0;
  return {
    get: (id) => actions.get(id),
    set: (id, action) => {
      if (action) actions.set(id, action);
      else actions.delete(id);
      version += 1;
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    version: () => version,
    layoutKey: () => JSON.stringify([...actions].map(([id, { name, primary }]) => [id, name, primary])),
  };
}

export interface ToolbarContextValue {
  actions: ToolbarActions;
  /** Ids of the actions that do not fit and are in the menu, in reading order. */
  hidden: readonly string[];
}

/** `null` outside a toolbar. */
export const ToolbarContext: React.Context<ToolbarContextValue | null> =
  React.createContext<ToolbarContextValue | null>(null);

/** Name of the `ToolbarGroup` around an action. */
export const ToolbarGroupContext: React.Context<string | undefined> = React.createContext<string | undefined>(
  undefined,
);

/** The element whose room the toolbar shares with others, such as a title. Without one it is the parent element. */
export interface ToolbarRoom {
  element: HTMLElement | null;
  /** Whether something that comes first, such as the title, is being cut. */
  crowded: () => boolean;
}

export const ToolbarRoomContext: React.Context<ToolbarRoom | null> = React.createContext<ToolbarRoom | null>(null);
