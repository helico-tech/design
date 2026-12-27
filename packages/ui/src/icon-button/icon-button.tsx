'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import type * as React from 'react';
import type { ButtonTone } from '../button/button';
import { type ControlSize, useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { Icon } from '../icons/icon';
import { Tooltip } from '../tooltip/tooltip';
import type { iconButtonSpec } from './icon-button.spec';

export type IconButtonVariant = (typeof iconButtonSpec.axes.variant)[number];

export interface IconButtonProps extends Omit<React.ComponentProps<typeof BaseButton>, 'aria-label' | 'children'> {
  /** The name of the action. Read by screen readers and shown as the tooltip. */
  label: string;
  icon: React.ReactNode;
  variant?: IconButtonVariant;
  tone?: ButtonTone;
  /** Leave it out to follow the container. */
  size?: ControlSize;
  /** Makes it a toggle. */
  pressed?: boolean;
  loading?: boolean;
  /** Shown in the tooltip: `Mod+F`, as in a `Kbd`. */
  shortcut?: string;
  /** `false` when the same words already stand next to the button. */
  tooltip?: boolean;
}

/** An action that people know by its icon. Prefer `Button` when there is room for a word. */
export function IconButton({
  label,
  icon,
  variant = 'ghost',
  tone = 'neutral',
  size,
  pressed,
  loading = false,
  disabled: ownDisabled,
  shortcut,
  tooltip = true,
  ...props
}: IconButtonProps): React.ReactElement {
  const controlSize = useControlSize(size);
  const disabled = useDisabled(ownDisabled);
  const button = (
    <BaseButton
      focusableWhenDisabled
      {...props}
      aria-label={label}
      aria-pressed={pressed}
      aria-busy={loading || undefined}
      data-slot="icon-button"
      data-variant={variant}
      data-tone={tone}
      data-size={controlSize}
      data-pressed={pressed ? '' : undefined}
      data-loading={loading ? '' : undefined}
      disabled={disabled || loading}
    >
      <span data-slot="icon-button-icon">{loading ? <Icon name="spinner" /> : icon}</span>
    </BaseButton>
  );
  if (!tooltip) return button;
  return (
    <Tooltip content={label} shortcut={shortcut} describes={false}>
      {button}
    </Tooltip>
  );
}
