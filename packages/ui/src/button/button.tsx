'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import type * as React from 'react';
import { type ControlSize, useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';
import type { buttonSpec } from './button.spec';

export type ButtonVariant = (typeof buttonSpec.axes.variant)[number];
export type ButtonTone = (typeof buttonSpec.axes.tone)[number];

export interface ButtonProps extends Omit<React.ComponentProps<typeof BaseButton>, 'nativeButton' | 'render'> {
  /** `primary` for the one main action of a view, `secondary` for the rest, `ghost` inside bars and rows. */
  variant?: ButtonVariant;
  /** `danger` only when the action destroys something. */
  tone?: ButtonTone;
  /** Leave it out to follow the container. */
  size?: ControlSize;
  /** Before the label. */
  icon?: React.ReactNode;
  /** After the label, for example an arrow that says where the button leads. */
  iconEnd?: React.ReactNode;
  /** Shows a spinner, keeps the width and blocks clicks. Keyboard focus stays on the button. */
  loading?: boolean;
}

/**
 * Starts an action. Use a verb as the label. To go somewhere, use `ButtonLink`.
 *
 * A disabled button keeps its place in the tab order, so that a tooltip can explain why it is disabled.
 */
export function Button({
  variant = 'secondary',
  tone = 'neutral',
  size,
  icon,
  iconEnd,
  loading = false,
  disabled: ownDisabled,
  children,
  ...props
}: ButtonProps): React.ReactElement {
  const controlSize = useControlSize(size);
  const disabled = useDisabled(ownDisabled);
  const { strings } = useDesign();
  return (
    <BaseButton
      focusableWhenDisabled
      {...props}
      aria-busy={loading || undefined}
      data-slot="button"
      data-variant={variant}
      data-tone={tone}
      data-size={controlSize}
      data-loading={loading ? '' : undefined}
      disabled={disabled || loading}
    >
      {icon ? <span data-slot="button-icon">{icon}</span> : null}
      <span data-slot="button-label">{children}</span>
      {iconEnd ? <span data-slot="button-icon">{iconEnd}</span> : null}
      {loading ? (
        <span data-slot="button-spinner">
          <Icon name="spinner" />
          <span data-visually-hidden="">{strings.loading}</span>
        </span>
      ) : null}
    </BaseButton>
  );
}

export interface ButtonLinkProps
  extends
    Omit<useRender.ComponentProps<'a'>, 'children'>,
    Pick<ButtonProps, 'icon' | 'iconEnd' | 'size' | 'tone' | 'variant'> {
  children: React.ReactNode;
  /** For routers: `render={<Link to="/plans" />}`. */
  render?: useRender.ComponentProps<'a'>['render'];
}

/**
 * A link that looks like a `Button`, for the main step to another page. It stays a link: people can open it in a new tab,
 * and a screen reader says that it leads somewhere. It cannot be disabled or loading; leave it out instead.
 */
export function ButtonLink({
  variant = 'secondary',
  tone = 'neutral',
  size,
  icon,
  iconEnd,
  children,
  render,
  ...props
}: ButtonLinkProps): React.ReactElement {
  const controlSize = useControlSize(size);
  const ownProps: Record<string, unknown> = {
    'data-slot': 'button',
    'data-variant': variant,
    'data-tone': tone,
    'data-size': controlSize,
    children: (
      <>
        {icon ? <span data-slot="button-icon">{icon}</span> : null}
        <span data-slot="button-label">{children}</span>
        {iconEnd ? <span data-slot="button-icon">{iconEnd}</span> : null}
      </>
    ),
  };
  return useRender({ defaultTagName: 'a', render, props: mergeProps<'a'>(ownProps, props) });
}
