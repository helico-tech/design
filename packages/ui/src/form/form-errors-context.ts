import * as React from 'react';

/** The `errors` of the `Form` around it, for an `ErrorSummary` that must know when a server has answered. */
export const FormErrorsContext: React.Context<object | undefined> = React.createContext<object | undefined>(undefined);
