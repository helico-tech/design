import type * as React from 'react';

export type OtpFieldProps = React.ComponentProps<'div'>;

/** Say what it is for, and which component to use when it is not the right one. */
export function OtpField(props: OtpFieldProps): React.ReactElement {
  return <div {...props} data-slot="otp-field" />;
}
