'use client';

import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group';
import type * as React from 'react';
import type { ChoiceOption } from '../core/choice-option';
import { type ControlSize, useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { Toggle, type ToggleProps } from '../toggle/toggle';

export interface ToggleGroupProps<Value extends string = string> extends Omit<
  React.ComponentProps<typeof BaseToggleGroup>,
  'aria-label' | 'children' | 'defaultValue' | 'loopFocus' | 'onValueChange' | 'orientation' | 'render' | 'value'
> {
  /** What the group is about, for screen readers. */
  label: string;
  /** An option with an icon shows only the icon, and its label as a tooltip. */
  items: readonly Omit<ChoiceOption<Value>, 'description'>[];
  /** Always a list, also when only one can be on. */
  value?: readonly Value[];
  defaultValue?: readonly Value[];
  onValueChange?: (value: Value[]) => void;
  /** Lets more than one be on at the same time. */
  multiple?: boolean;
  /** Shows the words beside the icons. */
  showLabels?: boolean;
  variant?: ToggleProps['variant'];
  /** Leave it out to follow the container. */
  size?: ControlSize;
}

/** Tools that belong together and can all be off, such as bold and italic. If one must stay on, use `SegmentedControl`. */
export function ToggleGroup<Value extends string = string>({
  label,
  items,
  value,
  defaultValue,
  onValueChange,
  showLabels,
  variant = 'secondary',
  size,
  disabled: ownDisabled,
  ...props
}: ToggleGroupProps<Value>): React.ReactElement {
  const controlSize = useControlSize(size);
  const disabled = useDisabled(ownDisabled);
  return (
    <BaseToggleGroup
      {...props}
      aria-label={label}
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange && ((next) => onValueChange(next as Value[]))}
      disabled={disabled}
      data-slot="toggle-group"
      data-variant={variant}
      data-size={controlSize}
    >
      {items.map((item) => (
        <Toggle
          key={item.value}
          value={item.value}
          label={item.label}
          icon={item.icon}
          showLabel={showLabels}
          disabled={item.disabled}
          variant={variant}
          size={controlSize}
        />
      ))}
    </BaseToggleGroup>
  );
}
