'use client';

import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import * as React from 'react';
import { ChoiceRow, useChoiceIds } from '../core/choice-row';
import { type ChoiceSize, useChoiceSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useFieldControl } from '../field/field-context';
import { Icon } from '../icons/icon';

export interface CheckboxRowProps extends Omit<
  React.ComponentProps<typeof BaseCheckbox.Root>,
  'children' | 'className' | 'nativeButton' | 'render' | 'style'
> {
  label?: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  size: ChoiceSize;
  invalid?: boolean;
  className?: string;
  style?: React.CSSProperties;
  'data-look'?: string;
}

/** The box with its words, without state of its own. `Checkbox` and `CheckboxGroup` draw it. Not for apps. */
export function CheckboxRow({
  label,
  description,
  icon,
  size,
  invalid,
  className,
  style,
  indeterminate,
  'data-look': look,
  ...props
}: CheckboxRowProps): React.ReactElement {
  const ids = useChoiceIds(props, { label: label !== undefined, description: Boolean(description) });
  const row = {
    className,
    style,
    'data-slot': 'checkbox',
    'data-size': size,
    'data-look': look,
    'data-disabled': props.disabled ? '' : undefined,
  };
  const box = (
    <BaseCheckbox.Root
      {...props}
      {...(label === undefined ? undefined : ids.control)}
      indeterminate={indeterminate}
      data-slot="checkbox-box"
      {...(invalid ? { 'data-invalid': '', 'aria-invalid': true } : {})}
    >
      <BaseCheckbox.Indicator
        keepMounted
        data-slot="checkbox-mark"
        // From the state and not from the prop: the box for a whole group is mixed by itself.
        render={(markProps, state) => (
          <span {...markProps}>
            <Icon name={state.indeterminate ? 'checkMixed' : 'check'} />
          </span>
        )}
      />
    </BaseCheckbox.Root>
  );
  // Without words of its own it takes the name of the `Field` around it.
  if (label === undefined) return <div {...row}>{box}</div>;
  return (
    <ChoiceRow {...row}>
      {box}
      {icon ? <span data-slot="checkbox-icon">{icon}</span> : null}
      <label {...ids.label} data-slot="checkbox-label">
        {label}
      </label>
      {description ? (
        <div {...ids.description} data-slot="checkbox-description">
          {description}
        </div>
      ) : null}
    </ChoiceRow>
  );
}

export interface CheckboxProps extends Omit<
  CheckboxRowProps,
  'icon' | 'inputRef' | 'onCheckedChange' | 'parent' | 'ref' | 'size'
> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Some of the things that it stands for are on. A click makes it checked. It is a look: the value stays `checked`. */
  indeterminate?: boolean;
  /** Stands beside the box, and a click on it counts. Leave it out in a `Field`, which has a label already. */
  label?: React.ReactNode;
  description?: React.ReactNode;
  /** Leave it out to follow the container. */
  size?: ChoiceSize;
  /** Marks it as wrong without a `Field` around it. */
  invalid?: boolean;
  ref?: React.Ref<HTMLElement>;
}

/**
 * Yes or no, for something that a button sends later. For a setting that works at once use `Switch`. Without `label` it
 * needs a `Field` around it, or `aria-label`.
 */
export function Checkbox({
  checked: checkedProp,
  defaultChecked,
  onCheckedChange,
  size,
  disabled,
  required,
  label,
  ref,
  ...props
}: CheckboxProps): React.ReactElement {
  const field = useFieldControl(label === undefined ? 'checkbox' : 'group');
  const [checked, setChecked, reset] = useFormValue(checkedProp, defaultChecked, false, onCheckedChange);
  const [input, setInput] = React.useState<HTMLInputElement | null>(null);
  useFormReset(input, reset);
  return (
    <CheckboxRow
      {...props}
      ref={ref}
      inputRef={setInput}
      label={label}
      size={useChoiceSize(size)}
      checked={checked}
      onCheckedChange={(next) => setChecked(next)}
      disabled={useDisabled(disabled || field?.disabled)}
      required={required ?? field?.required}
    />
  );
}
