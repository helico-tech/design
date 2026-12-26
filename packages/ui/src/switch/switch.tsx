'use client';

import { Switch as BaseSwitch } from '@base-ui/react/switch';
import * as React from 'react';
import { type ChoiceSize, useChoiceSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { ChoiceRow, useChoiceIds } from '../core/choice-row';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useFieldControl } from '../field/field-context';

export interface SwitchProps extends Omit<
  React.ComponentProps<typeof BaseSwitch.Root>,
  'children' | 'className' | 'inputRef' | 'nativeButton' | 'onCheckedChange' | 'render' | 'style'
> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Stands beside the switch, and a click on it counts. Leave it out in a `Field`, which has a label already. */
  label?: React.ReactNode;
  description?: React.ReactNode;
  /** Leave it out to follow the container. */
  size?: ChoiceSize;
  invalid?: boolean;
  className?: string;
  style?: React.CSSProperties;
  /** Forces a look for screenshots: `hover`, `active` or `focus`. */
  'data-look'?: string;
}

/**
 * Turns something on or off at once. When a button sends the choice later, use `Checkbox`. The label says what is on, and
 * does not change with the value. Without `label` it needs a `Field` around it, or `aria-label`.
 */
export function Switch({
  checked: checkedProp,
  defaultChecked,
  onCheckedChange,
  label,
  description,
  size,
  invalid,
  disabled: ownDisabled,
  required,
  className,
  style,
  'data-look': look,
  ...props
}: SwitchProps): React.ReactElement {
  const field = useFieldControl(label === undefined ? 'switch' : 'group');
  const disabled = useDisabled(ownDisabled || field?.disabled);
  const [checked, setChecked, reset] = useFormValue(checkedProp, defaultChecked, false, onCheckedChange);
  const [input, setInput] = React.useState<HTMLInputElement | null>(null);
  useFormReset(input, reset);
  const ids = useChoiceIds(props, { label: label !== undefined, description: Boolean(description) });
  const row = {
    className,
    style,
    'data-slot': 'switch',
    'data-size': useChoiceSize(size),
    'data-look': look,
    'data-disabled': disabled ? '' : undefined,
  };
  const track = (
    <BaseSwitch.Root
      {...props}
      {...(label === undefined ? undefined : ids.control)}
      inputRef={setInput}
      checked={checked}
      onCheckedChange={(next) => setChecked(next)}
      disabled={disabled}
      required={required ?? field?.required}
      data-slot="switch-track"
      {...(invalid ? { 'data-invalid': '', 'aria-invalid': true } : {})}
    >
      <BaseSwitch.Thumb data-slot="switch-thumb" />
    </BaseSwitch.Root>
  );
  if (label === undefined) return <div {...row}>{track}</div>;
  return (
    <ChoiceRow {...row}>
      {track}
      <label {...ids.label} data-slot="switch-label">
        {label}
      </label>
      {description ? (
        <div {...ids.description} data-slot="switch-description">
          {description}
        </div>
      ) : null}
    </ChoiceRow>
  );
}
