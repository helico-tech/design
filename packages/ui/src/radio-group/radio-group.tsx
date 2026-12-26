'use client';

import { Radio as BaseRadio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import * as React from 'react';
import type { ChoiceOption } from '../core/choice-option';
import { type ChoiceSize, useChoiceSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { ChoiceRow, useChoiceIds } from '../core/choice-row';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useFieldControl } from '../field/field-context';
import type { radioGroupSpec } from './radio-group.spec';

type Axes = typeof radioGroupSpec.axes;

export interface RadioGroupProps<Value extends string = string> extends Omit<
  React.ComponentProps<typeof BaseRadioGroup>,
  'children' | 'defaultValue' | 'inputRef' | 'onValueChange' | 'render' | 'value'
> {
  items: readonly ChoiceOption<Value>[];
  value?: Value | null;
  /** Leave it out to start without a choice. A choice cannot be taken back, so offer "None" if that is an answer. */
  defaultValue?: Value | null;
  onValueChange?: (value: Value) => void;
  /** `card` gives each option a box of its own, for options with a description or a picture. */
  appearance?: Axes['appearance'][number];
  orientation?: Axes['orientation'][number];
  /** Leave it out to follow the container. */
  size?: ChoiceSize;
  invalid?: boolean;
}

interface RadioOptionProps {
  option: ChoiceOption;
  disabled: boolean;
}

function RadioOption({ option, disabled }: RadioOptionProps): React.ReactElement {
  const ids = useChoiceIds({}, { label: true, description: Boolean(option.description) });
  return (
    <ChoiceRow data-slot="radio-option" data-disabled={disabled ? '' : undefined}>
      <BaseRadio.Root {...ids.control} value={option.value} disabled={disabled} data-slot="radio-dot">
        <BaseRadio.Indicator keepMounted data-slot="radio-mark" />
      </BaseRadio.Root>
      {option.icon ? <span data-slot="radio-option-icon">{option.icon}</span> : null}
      <label {...ids.label} data-slot="radio-option-label">
        {option.label}
      </label>
      {option.description ? (
        <div {...ids.description} data-slot="radio-option-description">
          {option.description}
        </div>
      ) : null}
    </ChoiceRow>
  );
}

/**
 * One choice from two to about seven options that people should compare. For more use `Select`, for two to five short
 * words that change the view use `SegmentedControl`. Its name comes from a `Field`, a `Fieldset` or `aria-label`.
 */
export function RadioGroup<Value extends string = string>({
  items,
  value: valueProp,
  defaultValue,
  onValueChange,
  appearance = 'list',
  orientation = 'vertical',
  size,
  disabled: ownDisabled,
  required,
  invalid,
  ref,
  ...props
}: RadioGroupProps<Value>): React.ReactElement {
  const field = useFieldControl('group');
  const disabled = useDisabled(ownDisabled || field?.disabled);
  const choiceSize = useChoiceSize(size);
  const [element, setElement] = React.useState<HTMLElement | null>(null);
  const setGroup = React.useCallback(
    (group: HTMLDivElement | null) => {
      setElement(group);
      if (typeof ref === 'function') return ref(group);
      if (ref) ref.current = group;
    },
    [ref],
  );
  const [value, setValue, reset] = useFormValue<Value | null>(valueProp, defaultValue, null, (next) => {
    if (next !== null) onValueChange?.(next);
  });
  useFormReset(element, reset);
  return (
    <BaseRadioGroup
      {...props}
      ref={setGroup}
      value={value}
      onValueChange={(next) => setValue(next)}
      disabled={disabled}
      required={required ?? field?.required}
      data-slot="radio-group"
      data-appearance={appearance}
      data-orientation={orientation}
      data-size={choiceSize}
      {...(invalid ? { 'data-invalid': '', 'aria-invalid': true } : {})}
    >
      {items.map((item) => (
        <RadioOption key={item.value} option={item} disabled={disabled || Boolean(item.disabled)} />
      ))}
    </BaseRadioGroup>
  );
}
