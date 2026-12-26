'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import type * as React from 'react';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';
import type { linkSpec } from './link.spec';

export interface LinkProps extends useRender.ComponentProps<'a'> {
  /** `inline` stands out in a text. `quiet` is for a list or a row where everything is a link. */
  appearance?: (typeof linkSpec.axes.appearance)[number];
  /** Opens in a new window, and says so with an arrow and in words. */
  external?: boolean;
  /** For routers: `render={<Link to="/ships" />}`. */
  render?: useRender.ComponentProps<'a'>['render'];
}

/** Goes to another place. For something that happens here use `Button`, for the main way on `ButtonLink`. */
export function Link({
  appearance = 'inline',
  external = false,
  render,
  children,
  ...props
}: LinkProps): React.ReactElement {
  const { strings } = useDesign();
  const ownProps: Record<string, unknown> = {
    ...(external ? { target: '_blank', rel: 'noreferrer' } : {}),
    'data-slot': 'link',
    'data-appearance': appearance,
    children: external ? (
      <>
        {children}
        <span data-slot="link-icon">
          <Icon name="external" />
        </span>
        {/* The space is in the hidden words, or people see one before the full stop after the link. */}
        <span data-visually-hidden=""> {strings.newWindow}</span>
      </>
    ) : (
      children
    ),
  };
  return useRender({ defaultTagName: 'a', render, props: mergeProps<'a'>(ownProps, props) });
}
