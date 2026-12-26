'use client';

import { Field as BaseField } from '@base-ui/react/field';
import { Radio as BaseRadio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import * as React from 'react';
import type { ChoiceOption } from '../core/choice-option';
import { useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useFieldControl } from '../field/field-context';
import { Tooltip } from '../tooltip/tooltip';
import type { segmentedControlSpec } from './segmented-control.spec';
import { useThumb } from './use-thumb';

export type SegmentedControlSize = (typeof segmentedControlSpec.axes.size)[number];

export interface SegmentedControlProps<Value extends string = string> extends Omit<
  React.ComponentProps<typeof BaseRadioGroup>,
  'children' | 'defaultValue' | 'inputRef' | 'onValueChange' | 'render' | 'value'
> {
  /** Two to five options with one or two words. An option with an icon shows only the icon, and its label as a tooltip. */
  items: readonly Omit<ChoiceOption<Value>, 'description'>[];
  value?: Value;
  /** The first option that is not disabled, if you leave it out: one is always on. */
  defaultValue?: Value;
  onValueChange?: (value: Value) => void;
  /** Shows the words beside the icons. */
  showLabels?: boolean;
  /** Fills the width of its place, with segments of the same width. */
  fullWidth?: boolean;
  /** Leave it out to follow the container. */
  size?: SegmentedControlSize;
  invalid?: boolean;
}

/**
 * Switches between a few views or modes at once. Its name comes from a `Field` or `aria-label`. For panels with their own
 * address use tabs.
 */
export function SegmentedControl<Value extends string = string>({
  items,
  value: valueProp,
  defaultValue,
  onValueChange,
  showLabels = false,
  fullWidth = false,
  size,
  disabled: ownDisabled,
  required,
  invalid,
  ...props
}: SegmentedControlProps<Value>): React.ReactElement {
  const has = (wanted: Value | null | undefined): boolean => items.some((item) => item.value === wanted);
  const first = items.find((item) => !item.disabled)?.value ?? null;
  const start = has(defaultValue) ? defaultValue : undefined;
  const field = useFieldControl('group');
  const disabled = useDisabled(ownDisabled || field?.disabled);
  const inherited = useControlSize(size);
  // The group is found through the thumb, so that the `ref` of the app can go on the group itself.
  const [thumb, setThumb] = React.useState<HTMLElement | null>(null);
  const [chosen, setValue, reset] = useFormValue<Value | null>(valueProp, start, first, (next) => {
    if (next !== null) onValueChange?.(next);
  });
  // One is always on, also when the chosen option went away.
  const value = valueProp === undefined && !has(chosen) ? (start ?? first) : chosen;
  useFormReset(thumb?.parentElement ?? null, reset);
  useThumb(thumb, value, items.map((item) => item.value).join('\n'));
  return (
    <BaseRadioGroup
      {...props}
      value={value}
      onValueChange={(next) => setValue(next)}
      disabled={disabled}
      required={required ?? field?.required}
      data-slot="segmented-control"
      data-size={inherited === 'xs' ? 'sm' : inherited}
      data-full-width={fullWidth ? '' : undefined}
      {...(invalid ? { 'data-invalid': '', 'aria-invalid': true } : {})}
    >
      <span ref={setThumb} data-slot="segmented-control-thumb" aria-hidden="true" />
      {items.map((item) => {
        const words = showLabels || !item.icon;
        const segment = (
          <BaseRadio.Root
            value={item.value}
            disabled={disabled || item.disabled}
            aria-label={item.label}
            data-slot="segment"
          >
            {item.icon ? <span data-slot="segment-icon">{item.icon}</span> : null}
            {words ? <span data-slot="segment-label">{item.label}</span> : null}
          </BaseRadio.Root>
        );
        // As `ChoiceRow`, without a box around it: in a `Field` all hidden inputs would get the same id.
        const option = field ? <BaseField.Item render={segment} /> : segment;
        if (words) return <React.Fragment key={item.value}>{option}</React.Fragment>;
        return (
          <Tooltip key={item.value} content={item.label} describes={false}>
            {option}
          </Tooltip>
        );
      })}
    </BaseRadioGroup>
  );
}
