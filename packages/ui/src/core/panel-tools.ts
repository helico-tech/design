import * as React from 'react';

/** The place beside the title of a `Panel` for the button of the chart that fills it. */
export interface PanelTools {
  /** `null` until somebody asked for it. */
  place: HTMLElement | null;
  /** Makes the place, and gives back what takes it away again. */
  claim: () => () => void;
}

export const PanelToolsContext = React.createContext<PanelTools | null>(null);
