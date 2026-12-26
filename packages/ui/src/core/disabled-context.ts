import * as React from 'react';

/** Set by `Fieldset`. Base UI does not tell its controls that the fieldset around them is disabled. */
export const DisabledContext: React.Context<boolean> = React.createContext(false);

/** A control is disabled by its own prop or by the fieldset around it. */
export function useDisabled(disabled = false): boolean {
  return React.useContext(DisabledContext) || disabled;
}
