'use client';

import { CheckboxGroup as BaseCheckboxGroup } from '@base-ui/react/checkbox-group';
import * as React from 'react';
import { CheckboxRow } from '../checkbox/checkbox';
import type { ChoiceOption } from '../core/choice-option';
import { type ChoiceSize, useChoiceSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useDesign } from '../design/provider';
import { useFieldControl } from '../field/field-context';
import { FieldsetContext } from '../fieldset/fieldset-context';
import type { checkboxGroupSpec } from './checkbox-group.spec';

type Axes = typeof checkboxGroupSpec.axes;

export interface CheckboxGroupProps<Value extends string = string> extends Omit<
  React.ComponentProps<typeof BaseCheckboxGroup>,
  'allValues' | 'children' | 'defaultValue' | 'onValueChange' | 'render' | 'value'
> {
  items: readonly ChoiceOption<Value>[];
  /**
   * The values that are on, in the order of `items`. Values that are not in `items` stay, behind the others: with a search
   * field above the list people keep what they chose before.
   */
  value?: readonly Value[];
  defaultValue?: readonly Value[];
  onValueChange?: (value: Value[]) => void;
  /** Puts a box above the others that switches all of them. `true` uses the words "Select all". */
  selectAll?: boolean | string;
  /** `card` gives each option a box of its own, for options with a description. */
  appearance?: Axes['appearance'][number];
  orientation?: Axes['orientation'][number];
  /** Leave it out to follow the container. */
  size?: ChoiceSize;
  /** At least one must be on. When every option is disabled nobody can choose, and nothing stops the form. */
  required?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  /** Name in a submitted form. In a `Field` with a `name` it is not needed. */
  name?: string;
}

const none: readonly never[] = [];

/** Several choices from a list that is in view. Its name comes from a `Field`, a `Fieldset` or `aria-label`. */
export function CheckboxGroup<Value extends string = string>({
  items,
  value: valueProp,
  defaultValue,
  onValueChange,
  selectAll = false,
  appearance = 'list',
  orientation = 'vertical',
  size,
  disabled: ownDisabled,
  required: ownRequired,
  readOnly,
  invalid,
  name,
  'aria-labelledby': labelledBy,
  ref,
  ...props
}: CheckboxGroupProps<Value>): React.ReactElement {
  const { strings } = useDesign();
  const field = useFieldControl('group', strings.chooseAtLeastOne);
  const legend = React.useContext(FieldsetContext);
  const disabled = useDisabled(ownDisabled || field?.disabled);
  const required = ownRequired ?? field?.required;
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
  const [value, setValue, reset] = useFormValue<readonly Value[]>(
    valueProp,
    defaultValue,
    none,
    onValueChange && ((next) => onValueChange([...next])),
  );
  useFormReset(element, reset);

  const known = items.map((item) => item.value);
  const others = value.filter((one) => !known.includes(one));
  // The same list as long as the same options are on: for Base UI another list is a change, which takes messages away.
  const inView = JSON.stringify(known.filter((one) => value.includes(one)));
  const on = React.useMemo(() => JSON.parse(inView) as string[], [inView]);
  // The browser knows no "at least one", so an empty group asks for its first box that people can press. That stops the form.
  const asked = required && value.length === 0 ? items.find((item) => !item.disabled) : undefined;
  // In a `Field` the message comes from there. The one of the browser is about a single box.
  const messageRef = React.useCallback(
    (input: HTMLInputElement | null) => {
      input?.setCustomValidity(strings.chooseAtLeastOne);
      return () => input?.setCustomValidity('');
    },
    [strings.chooseAtLeastOne],
  );

  const row = { size: choiceSize, readOnly, invalid, disabled };
  const named = labelledBy ?? (field || props['aria-label'] ? undefined : legend);
  return (
    <BaseCheckboxGroup
      {...props}
      {...(named ? { 'aria-labelledby': named } : {})}
      ref={setGroup}
      value={on}
      onValueChange={(next) => setValue([...known.filter((one) => next.includes(one)), ...others])}
      allValues={known}
      disabled={disabled}
      // Base UI tells it to the boxes only. A radio group says it itself.
      aria-disabled={disabled || undefined}
      data-slot="checkbox-group"
      data-appearance={appearance}
      data-orientation={orientation}
      {...(invalid ? { 'data-invalid': '' } : {})}
    >
      {selectAll ? (
        <div data-slot="checkbox-group-all">
          <CheckboxRow {...row} parent label={selectAll === true ? strings.selectAll : selectAll} />
        </div>
      ) : null}
      {items.map((item) => (
        <CheckboxRow
          {...row}
          key={item.value}
          value={item.value}
          name={name}
          label={item.label}
          description={item.description}
          icon={item.icon}
          disabled={disabled || item.disabled}
          required={item === asked}
          // It is the group that needs a choice, and not this option.
          aria-required={undefined}
          inputRef={item === asked && !field ? messageRef : undefined}
        />
      ))}
    </BaseCheckboxGroup>
  );
}
