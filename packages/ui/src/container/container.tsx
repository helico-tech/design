import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import type * as React from 'react';
import type { containerSpec } from './container.spec';

type Axes = typeof containerSpec.axes;

export interface ContainerProps extends useRender.ComponentProps<'div'> {
  /**
   * `prose` for a text to read, 60 to 75 characters. `form` for fields under each other. `page` for most things, `wide` for
   * tables and pictures.
   */
  width?: Axes['width'][number];
  /** The space at the sides. `none` inside something that has its own. */
  padding?: Axes['padding'][number];
}

/** Keeps content in the middle and as wide as people can use. The design knows the number. */
export function Container({ width = 'page', padding = 'md', render, ...props }: ContainerProps): React.ReactElement {
  const ownProps: Record<string, unknown> = { 'data-slot': 'container', 'data-width': width, 'data-padding': padding };
  return useRender({ defaultTagName: 'div', render, props: mergeProps<'div'>(props, ownProps) });
}
