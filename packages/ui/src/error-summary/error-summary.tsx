import type * as React from 'react';

export type ErrorSummaryProps = React.ComponentProps<'div'>;

/** Say what it is for, and which component to use when it is not the right one. */
export function ErrorSummary(props: ErrorSummaryProps): React.ReactElement {
  return <div {...props} data-slot="error-summary" />;
}
