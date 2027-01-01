import type * as React from 'react';

export type AutocompleteProps = React.ComponentProps<'div'>;

/** Say what it is for, and which component to use when it is not the right one. */
export function Autocomplete(props: AutocompleteProps): React.ReactElement {
  return <div {...props} data-slot="autocomplete" />;
}
