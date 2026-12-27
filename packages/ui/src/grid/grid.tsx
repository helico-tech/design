import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import type * as React from 'react';
import type { gridSpec } from './grid.spec';

type Axes = typeof gridSpec.axes;

export interface GridProps extends useRender.ComponentProps<'div'> {
  /** The most that stand beside each other. */
  columns?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Of one column. When they do not all fit, there are fewer beside each other, and on a phone one. */
  minWidth?: Axes['min-width'][number];
  /** A step of the spacing scale of the design. */
  gap?: Axes['gap'][number];
  /** `stretch` gives the cards of one row the same height. */
  align?: Axes['align'][number];
}

/** Things of one kind beside and under each other, such as cards. For rows and columns with a meaning use `Table`. */
export function Grid({
  columns = 3,
  minWidth = 'md',
  gap = 'md',
  align = 'stretch',
  render,
  ...props
}: GridProps): React.ReactElement {
  const ownProps: Record<string, unknown> = {
    'data-slot': 'grid',
    'data-columns': columns,
    'data-min-width': minWidth,
    'data-gap': gap,
    'data-align': align,
  };
  return useRender({ defaultTagName: 'div', render, props: mergeProps<'div'>(props, ownProps) });
}
