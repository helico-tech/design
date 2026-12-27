import { Separator as BaseSeparator } from '@base-ui/react/separator';
import type * as React from 'react';

export interface SeparatorProps extends Omit<React.ComponentProps<typeof BaseSeparator>, 'children' | 'render'> {
  /** A word in the line, for example "or" between two ways to sign in. Only for a horizontal one. */
  label?: string;
}

/** A line between things of another kind. Room between them is often enough. */
export function Separator({ label, ...props }: SeparatorProps): React.ReactElement {
  return (
    // What is in a separator is not read out, so the word is also its name.
    <BaseSeparator aria-label={label} {...props} data-slot="separator" data-labelled={label ? '' : undefined}>
      {label ? <span data-slot="separator-label">{label}</span> : null}
    </BaseSeparator>
  );
}
