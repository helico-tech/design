'use client';

import { Select as BaseSelect } from '@base-ui/react/select';
import { Toolbar as BaseToolbar } from '@base-ui/react/toolbar';
import * as React from 'react';
import type { ChoiceOption } from '../core/choice-option';
import { type ControlSize, useControlSize } from '../core/control-size';
import { useFormValue } from '../core/use-controlled';
import { useDisabled } from '../core/disabled-context';
import { isOpeningPress, useEarlyKeys } from '../core/early-keys';
import { useFocusWhenMarked } from '../core/use-focus-when-marked';
import { useFormReset } from '../core/use-form-reset';
import { useDesign } from '../design/provider';
import { type FieldAppearance, useFieldControl } from '../field/field-context';
import { Icon } from '../icons/icon';
import { layerProps } from '../layer/layer';
import { ToolbarContext } from '../toolbar/toolbar-context';

/** The label is also the text for type-to-select. */
export type SelectOption<Value extends string = string> = ChoiceOption<Value>;

export interface SelectGroup<Value extends string = string> {
  label: string;
  options: readonly SelectOption<Value>[];
}

export interface SelectProps<Value extends string = string> extends Omit<
  React.ComponentProps<typeof BaseSelect.Trigger>,
  'children' | 'defaultValue' | 'name' | 'render' | 'type' | 'value'
> {
  /** Options, or groups of options. */
  items: readonly (SelectGroup<Value> | SelectOption<Value>)[];
  value?: Value | null;
  defaultValue?: Value | null;
  onValueChange?: (value: Value) => void;
  /** Shown while nothing is chosen. */
  placeholder?: string;
  /** Leave it out to follow the container. */
  size?: ControlSize;
  /** Leave it out to follow the `Field`. */
  appearance?: FieldAppearance;
  /** Name in a submitted form. */
  name?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function Item({ option }: { option: SelectOption }): React.ReactElement {
  const marked = useFocusWhenMarked();
  return (
    <BaseSelect.Item
      {...marked}
      data-slot="select-item"
      value={option.value}
      label={option.label}
      disabled={option.disabled}
    >
      <BaseSelect.ItemIndicator data-slot="select-item-indicator" keepMounted>
        <Icon name="check" />
      </BaseSelect.ItemIndicator>
      <BaseSelect.ItemText data-slot="select-item-text">
        {option.icon ? (
          <span data-slot="select-item-icon" aria-hidden="true">
            {option.icon}
          </span>
        ) : null}
        {option.label}
      </BaseSelect.ItemText>
      {option.description ? <span data-slot="select-item-description">{option.description}</span> : null}
    </BaseSelect.Item>
  );
}

/**
 * Chooses one value from a short list. For more than about 20 options use a combobox, for two to five that people
 * should compare use a radio group. Put it in a `Field`, or give it `aria-label`.
 */
export function Select<Value extends string = string>({
  items,
  value: valueProp,
  defaultValue,
  onValueChange,
  placeholder,
  size,
  appearance,
  name,
  disabled: ownDisabled,
  readOnly,
  required,
  invalid,
  defaultOpen,
  onOpenChange,
  ref,
  ...props
}: SelectProps<Value>): React.ReactElement {
  const { design, portal } = useDesign();
  const field = useFieldControl('button');
  const disabled = useDisabled(ownDisabled);
  const toolbar = React.useContext(ToolbarContext);
  const controlSize = useControlSize(size);
  const [element, setElement] = React.useState<HTMLElement | null>(null);
  const [value, setValue, reset] = useFormValue<Value | null>(valueProp, defaultValue, null, (next) => {
    if (next !== null) onValueChange?.(next);
  });
  useFormReset(element, reset);

  const early = useEarlyKeys<HTMLDivElement>();
  const options = items.flatMap((item) => ('options' in item ? item.options : [item]));
  const { overlapTrigger } = design.options.select;

  const trigger = (
    <BaseSelect.Trigger
      {...props}
      ref={(node) => {
        setElement(node);
        if (typeof ref === 'function') return ref(node);
        if (ref) ref.current = node;
      }}
      onMouseDown={(event) => {
        props.onMouseDown?.(event);
        if (isOpeningPress(event)) early.start(event.currentTarget);
      }}
      data-slot="select-trigger"
      data-size={controlSize}
      data-appearance={appearance ?? field?.appearance ?? 'form'}
      {...(invalid ? { 'data-invalid': '', 'aria-invalid': true } : {})}
    >
      <BaseSelect.Value data-slot="select-value" placeholder={placeholder} />
      <BaseSelect.Icon data-slot="select-icon">
        <Icon name="selectArrow" />
      </BaseSelect.Icon>
    </BaseSelect.Trigger>
  );

  return (
    <BaseSelect.Root<Value>
      items={options as { value: Value; label: string }[]}
      value={value}
      onValueChange={setValue}
      name={name}
      disabled={disabled}
      readOnly={readOnly}
      required={required ?? field?.required}
      defaultOpen={defaultOpen}
      onOpenChange={(open) => {
        if (open) early.start();
        onOpenChange?.(open);
      }}
    >
      {toolbar ? <BaseToolbar.Button disabled={disabled} render={trigger} /> : trigger}
      <BaseSelect.Portal container={portal}>
        <BaseSelect.Positioner
          data-slot="select-positioner"
          alignItemWithTrigger={overlapTrigger}
          align="start"
          sideOffset={4}
          collisionPadding={8}
        >
          <BaseSelect.Popup ref={early.list} {...layerProps('list')} data-slot="select-popup" data-size={controlSize}>
            <BaseSelect.ScrollUpArrow data-slot="select-scroll-arrow">
              <Icon name="scrollUp" />
            </BaseSelect.ScrollUpArrow>
            <BaseSelect.List data-slot="select-list">
              {items.map((item) =>
                'options' in item ? (
                  <BaseSelect.Group key={item.label} data-slot="select-group">
                    <BaseSelect.GroupLabel data-slot="select-group-label">{item.label}</BaseSelect.GroupLabel>
                    {item.options.map((option) => (
                      <Item key={option.value} option={option} />
                    ))}
                  </BaseSelect.Group>
                ) : (
                  <Item key={item.value} option={item} />
                ),
              )}
            </BaseSelect.List>
            <BaseSelect.ScrollDownArrow data-slot="select-scroll-arrow">
              <Icon name="scrollDown" />
            </BaseSelect.ScrollDownArrow>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
