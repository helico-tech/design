import * as React from 'react';

/** Id of the legend. It names a group of options that has no `Field` around it. */
export const FieldsetContext: React.Context<string | undefined> = React.createContext<string | undefined>(undefined);
