'use client';

import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import * as React from 'react';
import { colorText, parseColor } from '../color-picker/color';
import { type ChoiceSize, useChoiceSize } from '../core/control-size';
import { useCssVariables } from '../core/use-css-variables';
import { useDisabled } from '../core/disabled-context';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useDesign } from '../design/provider';
import { useFieldControl } from '../field/field-context';
import { Icon } from '../icons/icon';

export interface Swatch {
  /** A CSS colour, unique in the palette. */
  value: string;
  /** A name such as "Sea blue", not just the colour value. */
  label: string;
  disabled?: boolean;
}

export interface SwatchPickerProps extends Omit<
  React.ComponentProps<typeof RadioGroup>,
  'children' | 'defaultValue' | 'value' | 'onValueChange' | 'render'
> {
  colors: readonly Swatch[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  /** Adds a radio for no colour. Its submitted value is the empty string. */
  allowNone?: boolean;
  shape?: 'circle' | 'square';
  size?: ChoiceSize;
}

function equivalent(a: string, b: string): boolean {
  const x = parseColor(a);
  const y = parseColor(b);
  return Boolean(x && y && colorText(x.rgb, 'rgb', true) === colorText(y.rgb, 'rgb', true));
}

function SwatchOption({ value, label, disabled }: Swatch): React.ReactElement {
  const ink = useCssVariables<HTMLSpanElement>({ '--ui-swatch-color': value || null });
  return (
    <Radio.Root
      data-slot="swatch-option"
      data-none={value === '' ? '' : undefined}
      value={value}
      aria-label={label}
      title={label}
      disabled={disabled}
    >
      <span {...ink} data-slot="swatch-color" aria-hidden="true" />
      <Radio.Indicator data-slot="swatch-mark" aria-hidden="true">
        <Icon name="check" />
      </Radio.Indicator>
    </Radio.Root>
  );
}

/** Choose one named colour. A check mark identifies the choice without relying on colour. */
export function SwatchPicker({
  colors,
  value,
  defaultValue,
  onValueChange,
  allowNone,
  shape = 'circle',
  size,
  disabled,
  ref,
  required,
  ...props
}: SwatchPickerProps): React.ReactElement {
  const { strings } = useDesign();
  const field = useFieldControl('group');
  const blocked = useDisabled(disabled || field?.disabled);
  const controlSize = useChoiceSize(size);
  const [picked, setPicked, reset] = useFormValue<string | null>(value, defaultValue, null, onValueChange);
  const [element, setElement] = React.useState<HTMLDivElement | null>(null);
  const attach = React.useCallback(
    (node: HTMLDivElement | null) => {
      setElement(node);
      if (typeof ref === 'function') return ref(node);
      if (ref) ref.current = node;
    },
    [ref],
  );
  useFormReset(element, reset);
  const selected =
    colors.find((one) => one.value === picked)?.value ??
    (picked === null ? null : (colors.find((one) => equivalent(one.value, picked))?.value ?? picked));
  return (
    <RadioGroup
      {...props}
      ref={attach}
      data-slot="swatch-picker"
      data-shape={shape}
      data-size={controlSize}
      disabled={blocked}
      required={required ?? field?.required}
      value={selected ?? (allowNone ? '' : null)}
      onValueChange={(next) => setPicked(next === '' ? null : next)}
    >
      {colors.map((one) => (
        <SwatchOption key={one.value} {...one} />
      ))}
      {allowNone && <SwatchOption value="" label={strings.swatchNone} />}
    </RadioGroup>
  );
}
