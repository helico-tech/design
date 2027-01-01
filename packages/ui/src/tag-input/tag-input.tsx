import type * as React from 'react';

export type TagInputProps = React.ComponentProps<'div'>;

/** Say what it is for, and which component to use when it is not the right one. */
export function TagInput(props: TagInputProps): React.ReactElement {
  return <div {...props} data-slot="tag-input" />;
}
