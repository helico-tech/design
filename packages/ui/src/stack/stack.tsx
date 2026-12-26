import type * as React from 'react';
import type { stackSpec } from './stack.spec';

type Axes = typeof stackSpec.axes;

export interface StackProps extends React.ComponentProps<'div'> {
  direction?: Axes['direction'][number];
  /** A step of the design's own spacing scale. */
  gap?: Axes['gap'][number];
  /** For controls and words in one row, `baseline` puts all text on one line. `center` can be a pixel off. */
  align?: Axes['align'][number];
  justify?: Axes['justify'][number];
  wrap?: boolean;
}

/** Puts things in a column or a row with even space. This is how pages do layout: they have no CSS of their own. */
export function Stack({
  direction = 'column',
  gap = 'md',
  align = 'stretch',
  justify = 'start',
  wrap = false,
  ...props
}: StackProps): React.ReactElement {
  return (
    <div
      {...props}
      data-slot="stack"
      data-direction={direction}
      data-gap={gap}
      data-align={align}
      data-justify={justify}
      data-wrap={wrap ? '' : undefined}
    />
  );
}
