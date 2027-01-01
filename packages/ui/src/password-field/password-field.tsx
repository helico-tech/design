import type * as React from 'react';

export type PasswordFieldProps = React.ComponentProps<'div'>;

/** Say what it is for, and which component to use when it is not the right one. */
export function PasswordField(props: PasswordFieldProps): React.ReactElement {
  return <div {...props} data-slot="password-field" />;
}
