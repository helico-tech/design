'use client';

import { Slider as BaseSlider } from '@base-ui/react/slider';
import * as React from 'react';
import { type ChoiceSize, useChoiceSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { useFormValue } from '../core/use-controlled';
import { useHydrated } from '../core/use-hydrated';
import { useFormReset } from '../core/use-form-reset';
import { useDesign } from '../design/provider';
import { useFieldControl } from '../field/field-context';

export interface SliderMark {
  value: number;
  label?: string;
}

const noMarks: readonly SliderMark[] = [];

/** One number, or two for a range. */
export type SliderValue = number | readonly [number, number];
type Plain<Value> = Value extends number ? number : readonly [number, number];

export interface SliderProps<Value extends SliderValue = number> extends Omit<
  React.ComponentProps<typeof BaseSlider.Root>,
  'children' | 'defaultValue' | 'onValueChange' | 'onValueCommitted' | 'render' | 'thumbAlignment' | 'value'
> {
  value?: Value;
  /** Without it the slider starts at `min`. Give two numbers for a range. */
  defaultValue?: Value;
  /** For each step of a drag. */
  onValueChange?: (value: Plain<Value>) => void;
  /** Once, when the person lets go. For work that costs time. */
  onValueCommitted?: (value: Plain<Value>) => void;
  /**
   * Lines at these values, with a name if you give one. The thumb still stops at every `step`. Screen readers hear the name
   * in place of the number.
   */
  marks?: readonly SliderMark[];
  /** Shows the value beside the slider, in `format` and with `unit`. */
  showValue?: boolean;
  unit?: string;
  /** Leave it out to follow the container. */
  size?: ChoiceSize;
  invalid?: boolean;
  /** Forces a look for screenshots: `hover`, `active` or `focus`. */
  'data-look'?: string;
}

/** The longest text that the value can show, so that the line keeps its length while the number grows. */
function widest(min: number, max: number, step: number, textOf: (value: number) => string): string {
  const texts = [min, min + step, max - step, max].map(textOf);
  return texts.reduce((longest, text) => (text.length > longest.length ? text : longest));
}

/**
 * A rough choice within a range, where people see the effect at once. When the exact number counts use `NumberField`, or
 * both. Its name comes from a `Field`, a `Label` or `aria-label`. A range needs a `Field` or `aria-label` to tell its two
 * ends apart.
 */
export function Slider<Value extends SliderValue = number>({
  value: valueProp,
  defaultValue,
  onValueChange,
  onValueCommitted,
  min = 0,
  max = 100,
  format,
  // In a percentage, 1 is the whole range.
  step = format?.style === 'percent' ? 0.01 : 1,
  largeStep = format?.style === 'percent' ? 0.1 : undefined,
  locale: ownLocale,
  marks = noMarks,
  showValue = false,
  unit,
  size,
  invalid,
  orientation = 'horizontal',
  disabled: ownDisabled,
  id,
  ref,
  'aria-label': label,
  'data-look': look,
  ...props
}: SliderProps<Value>): React.ReactElement {
  const { strings, locale: pageLocale } = useDesign();
  const locale = ownLocale ?? pageLocale;
  const field = useFieldControl('group');
  const disabled = useDisabled(ownDisabled || field?.disabled);
  const [element, setElement] = React.useState<HTMLElement | null>(null);
  const setRoot = React.useCallback(
    (root: HTMLDivElement | null) => {
      setElement(root);
      if (typeof ref === 'function') return ref(root);
      if (ref) ref.current = root;
    },
    [ref],
  );
  const [value, setValue, reset] = useFormValue<SliderValue>(
    valueProp,
    defaultValue,
    min,
    onValueChange as ((next: SliderValue) => void) | undefined,
  );
  useFormReset(element, reset);

  const withUnit = (text: string): string => (unit ? `${text} ${unit}` : text);
  const valueText = (texts: readonly string[]): string => withUnit(texts.join(' – '));
  const isRange = typeof value !== 'number';
  // The two handles of a range need a name of their own, or both have the one of the `Field`.
  const name = label ?? (isRange ? field?.name : undefined);

  // Base UI has no way to give these to the inputs in its handles. A `Label` needs the `id` of an input.
  React.useLayoutEffect(() => {
    const input = element?.querySelector('input');
    if (!input || id === undefined) return;
    const ownId = input.id;
    input.id = id;
    return () => {
      input.id = ownId;
    };
  }, [element, id, isRange]);
  React.useLayoutEffect(() => {
    if (!element || !invalid) return;
    const inputs = [...element.querySelectorAll('input')];
    for (const input of inputs) input.setAttribute('aria-invalid', 'true');
    return () => {
      for (const input of inputs) input.removeAttribute('aria-invalid');
    };
  }, [element, invalid, isRange]);

  return (
    <BaseSlider.Root
      {...props}
      // The places come as styles, which a strict content policy blocks in the page of a server. So it draws again.
      key={useHydrated() ? 'browser' : 'server'}
      ref={setRoot}
      aria-label={label}
      value={value}
      onValueChange={(next) => setValue(next)}
      onValueCommitted={onValueCommitted && ((next) => onValueCommitted(next as Plain<Value>))}
      min={min}
      max={max}
      step={step}
      largeStep={largeStep}
      format={format}
      locale={locale}
      orientation={orientation}
      disabled={disabled}
      // Base UI says it on the handles only, and the value belongs to it too.
      aria-disabled={disabled || undefined}
      // `edge` puts a script in the page, which a strict content security policy blocks.
      thumbAlignment="edge-client-only"
      data-slot="slider"
      data-orientation={orientation}
      data-size={useChoiceSize(size)}
      data-marked={marks.length > 0 ? '' : undefined}
      data-look={look}
      {...(invalid ? { 'data-invalid': '' } : {})}
    >
      <BaseSlider.Control data-slot="slider-control">
        <BaseSlider.Track data-slot="slider-track">
          <BaseSlider.Indicator data-slot="slider-indicator" />
          {(isRange ? [0, 1] : [0]).map((index) => (
            <BaseSlider.Thumb
              key={index}
              index={index}
              data-slot="slider-thumb"
              getAriaLabel={
                name === undefined
                  ? undefined
                  : () => (isRange ? (index ? strings.rangeEnd : strings.rangeStart).replace('{label}', name) : name)
              }
              getAriaValueText={(text, number) => marks.find((mark) => mark.value === number)?.label ?? withUnit(text)}
            />
          ))}
        </BaseSlider.Track>
      </BaseSlider.Control>
      {marks.length > 0 ? (
        <div data-slot="slider-marks" aria-hidden="true">
          {marks.map((mark) => {
            const place = `${((mark.value - min) / (max - min)) * 100}%`;
            const edge = mark.value === min ? 'start' : mark.value === max ? 'end' : undefined;
            return (
              <span
                key={mark.value}
                data-slot="slider-mark"
                // The name of the first and the last mark stays within the slider.
                data-edge={edge}
                style={orientation === 'vertical' ? { insetBlockEnd: place } : { insetInlineStart: place }}
              >
                {mark.label ? <span data-slot="slider-mark-label">{mark.label}</span> : null}
              </span>
            );
          })}
        </div>
      ) : null}
      {showValue ? (
        <BaseSlider.Value
          data-slot="slider-value"
          data-widest={widest(min, max, step, (number) => {
            const text = new Intl.NumberFormat(locale, format).format(number);
            return valueText(isRange ? [text, text] : [text]);
          })}
          // The server may have another language.
          suppressHydrationWarning
        >
          {valueText}
        </BaseSlider.Value>
      ) : null}
    </BaseSlider.Root>
  );
}
