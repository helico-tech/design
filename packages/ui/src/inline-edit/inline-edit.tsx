import type * as React from 'react';

export type InlineEditProps = React.ComponentProps<'div'>;

/** Say what it is for, and which component to use when it is not the right one. */
export function InlineEdit(props: InlineEditProps): React.ReactElement {
  return <div {...props} data-slot="inline-edit" />;
}
