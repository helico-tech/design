import * as React from 'react';

export interface SidebarContextValue {
  /** Only icons are visible. Names move to tooltips. */
  rail: boolean;
  /** Closes the drawer on a narrow screen after the user chose something. */
  onChoose?: () => void;
}

export const SidebarContext: React.Context<SidebarContextValue> = React.createContext<SidebarContextValue>({
  rail: false,
});
