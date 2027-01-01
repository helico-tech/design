import type * as React from 'react';

export type SecretFieldProps = React.ComponentProps<'div'>;

/** Say what it is for, and which component to use when it is not the right one. */
export function SecretField(props: SecretFieldProps): React.ReactElement {
  return <div {...props} data-slot="secret-field" />;
}
