'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import type * as React from 'react';
import { type ControlSize, useControlSize } from '../core/control-size';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';
import type { buttonSpec } from './button.spec';

export type ButtonVariant = (typeof buttonSpec.axes.variant)[number];
export type ButtonTone = (typeof buttonSpec.axes.tone)[number];

export interface ButtonProps extends React.ComponentProps<typeof BaseButton> {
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
 * Starts an action. Use a verb as the label. To go somewhere, render a link:
 * `<Button render={<a href="/plans" />} nativeButton={false}>`.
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
  disabled = false,
  children,
  ...props
}: ButtonProps): React.ReactElement {
  const controlSize = useControlSize(size);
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
