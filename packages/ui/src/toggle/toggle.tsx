'use client';

import { Toggle as BaseToggle } from '@base-ui/react/toggle';
import type * as React from 'react';
import { type ControlSize, useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { Tooltip } from '../tooltip/tooltip';
import type { toggleSpec } from './toggle.spec';

type Axes = typeof toggleSpec.axes;

export interface ToggleProps extends Omit<
  React.ComponentProps<typeof BaseToggle>,
  'aria-label' | 'children' | 'nativeButton' | 'onPressedChange' | 'render'
> {
  /** Names what is on, such as "Bold". It does not change with the state: a screen reader says "pressed" itself. */
  label: string;
  icon?: React.ReactNode;
  /** Shows the words beside the icon. Without them they are in a tooltip. */
  showLabel?: boolean;
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  variant?: Axes['variant'][number];
  /** Leave it out to follow the container. */
  size?: ControlSize;
}

/**
 * A button that stays down, for tools and view options. It has no value in a form: use `Checkbox` or `Switch` there. In a
 * `Toolbar` use `ToolbarButton pressed`.
 */
export function Toggle({
  label,
  icon,
  showLabel = !icon,
  onPressedChange,
  variant = 'ghost',
  size,
  disabled,
  ...props
}: ToggleProps): React.ReactElement {
  const words = showLabel || !icon;
  const toggle = (
    <BaseToggle
      {...props}
      aria-label={words ? undefined : label}
      onPressedChange={onPressedChange && ((pressed) => onPressedChange(pressed))}
      disabled={useDisabled(disabled)}
      data-slot="toggle"
      data-variant={variant}
      data-size={useControlSize(size)}
      data-icon-only={words ? undefined : ''}
    >
      {icon ? <span data-slot="toggle-icon">{icon}</span> : null}
      {words ? <span data-slot="toggle-label">{label}</span> : null}
    </BaseToggle>
  );
  if (words) return toggle;
  return (
    <Tooltip content={label} describes={false}>
      {toggle}
    </Tooltip>
  );
}
