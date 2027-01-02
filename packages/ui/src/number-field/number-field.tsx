'use client';

import { NumberField as BaseNumberField } from '@base-ui/react/number-field';
import * as React from 'react';
import { flushSync } from 'react-dom';
import { useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { isForInputMethod } from '../core/keys';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useDesign } from '../design/provider';
import { FieldContext } from '../field/field-context';
import { FieldFrame, type FieldFrameOptions } from '../field-frame/field-frame';
import { InputGroupContext, useDescribedBy } from '../field-frame/input-group-context';
import { Icon } from '../icons/icon';
import { calculate, isSum } from './calculate';

export interface NumberFieldProps
  extends
    Omit<
      React.ComponentProps<typeof BaseNumberField.Input>,
      'className' | 'defaultValue' | 'max' | 'min' | 'render' | 'step' | 'style' | 'value' | keyof FieldFrameOptions
    >,
    FieldFrameOptions,
    Pick<
      React.ComponentProps<typeof BaseNumberField.Root>,
      'format' | 'largeStep' | 'locale' | 'max' | 'min' | 'name' | 'smallStep'
    > {
  /** In a `format` for a percentage 0.5 is 50%, and `step` is 0.01 if you leave it out. */
  step?: React.ComponentProps<typeof BaseNumberField.Root>['step'];
  /** `null` while the field is empty. */
  value?: number | null;
  defaultValue?: number | null;
  /** While people type, step or drag. */
  onValueChange?: (value: number | null) => void;
  /** Once, when they are done: on blur, on Enter, on release and on each key press that steps. For work that costs time. */
  onValueCommitted?: (value: number | null) => void;
  /** After the number, such as `min` or `%`. Screen readers hear it as a description. */
  unit?: string;
  /** Shows "Mixed" in place of `value`, when several things are selected. The first change gives all of them one value. */
  mixed?: boolean;
  /**
   * People may type a sum, such as `100/3`. Enter or leaving the field gives the result. A sum that nobody can read stays
   * there after Enter, marked as wrong. When people leave it, the last number comes back.
   */
  expression?: boolean;
  /**
   * Buttons for one step up and down. On by default in a `form` field that is not in an `InputGroup`. A design may leave them out of view: the arrow keys
   * always work.
   */
  stepper?: boolean;
  /** A letter or icon inside the field that people drag sideways to change the number, for a panel with many numbers. */
  scrubLabel?: React.ReactNode;
}

/** As if a person typed it, so that Base UI reads, checks and formats it like every other text. */
function typeInto(input: HTMLInputElement, text: string): void {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, text);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

/** Keys that only have a meaning in a sum. One that we cannot read must be seen, or `2^3` would become 23. */
const signs = /^[-+*/()^%:xX×÷−\s]$/;

/**
 * A number that people type or step. Arrow keys step by `step`, with Shift by `largeStep` and with Alt by `smallStep`. For a
 * rough choice within a range use `Slider`. Not for numbers that nobody counts with, such as a postcode.
 */
export function NumberField({
  value: valueProp,
  defaultValue,
  onValueChange,
  onValueCommitted,
  min,
  max,
  format,
  // Steps of 1 would go from 0% to 100% at once, and a form with `min` would refuse everything between them.
  step = format?.style === 'percent' ? 0.01 : undefined,
  smallStep = format?.style === 'percent' ? 0.001 : undefined,
  largeStep = format?.style === 'percent' ? 0.1 : undefined,
  locale: ownLocale,
  name,
  unit,
  mixed = false,
  expression = false,
  stepper,
  scrubLabel,
  placeholder,
  size,
  appearance,
  invalid,
  disabled: ownDisabled,
  readOnly,
  required,
  className,
  style,
  ref,
  form,
  onKeyDown,
  onFocus,
  onBlur,
  onChange,
  onPaste,
  'data-look': look,
  'aria-describedby': ownDescribedBy,
  ...props
}: NumberFieldProps): React.ReactElement {
  const { strings, locale: pageLocale } = useDesign();
  const locale = ownLocale ?? pageLocale;
  const field = React.useContext(FieldContext);
  const controlSize = useControlSize(size);
  const disabled = useDisabled(ownDisabled || field?.disabled);
  const unitId = React.useId();
  const isInGroup = React.useContext(InputGroupContext) !== null;
  const describedBy = useDescribedBy(ownDescribedBy, unit !== undefined && unit !== '' && unitId);
  const [input, setInput] = React.useState<HTMLInputElement | null>(null);
  const [value, setValue, reset] = useFormValue<number | null>(valueProp, defaultValue, null, onValueChange);
  /** The text of a sum that is not finished. Base UI only accepts characters of a number. */
  const [sum, setSum] = React.useState<string | null>(null);
  /** After Enter on a sum without a result. */
  const [isUnreadable, setUnreadable] = React.useState(false);

  const shown = mixed ? null : value;
  /** What this field said last. Another number in `shown` comes from the app. */
  const told = React.useRef(shown);
  /** The app may answer with another number, such as a rounded one. That waits until people are done, as Base UI does. */
  const isAnswering = React.useRef(false);
  /** Whether people changed the text, so that Base UI leaves it alone until they leave. */
  const isTyped = React.useRef(false);
  const leaving = React.useRef<'forget' | 'read' | undefined>(undefined);
  /** Whether the number is another one than people typed, because of `min` and `max` or the format. */
  const isCorrected = React.useRef(false);

  const [, drawAgain] = React.useReducer((count: number) => count + 1, 0);

  const change = (next: number | null): void => {
    told.current = next;
    isAnswering.current = true;
    window.setTimeout(() => {
      isAnswering.current = false;
    });
    // To give all of them the number that the app already holds is a change too.
    if (mixed && Object.is(next, value)) onValueChange?.(next);
    else setValue(next);
  };
  const endSum = (): void => {
    setSum(null);
    setUnreadable(false);
  };
  /**
   * Base UI writes the number in its own way when people leave the input, and until then it shows only what they typed. So it
   * hears that they left and came back. `read` takes the number from the text, `forget` keeps the one there is.
   */
  const rewrite = (element: HTMLInputElement, mode: 'forget' | 'read'): void => {
    if (!isTyped.current) return;
    isTyped.current = false;
    leaving.current = mode;
    const hadFocus = element.matches(':focus');
    element.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    if (hadFocus) element.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    leaving.current = undefined;
    // It writes the number when it draws.
    drawAgain();
  };
  useFormReset(input, () => {
    endSum();
    reset();
    if (input) rewrite(input, 'forget');
  });
  const showFromApp = React.useEffectEvent(() => {
    if (Object.is(shown, told.current)) return;
    told.current = shown;
    if (isAnswering.current) return;
    endSum();
    if (input) rewrite(input, 'forget');
  });
  React.useLayoutEffect(() => showFromApp(), [shown]);

  const finish = (element: HTMLInputElement): void => {
    const result = calculate(sum ?? '', locale, format);
    flushSync(() => {
      endSum();
      if (result === null) return;
      const writer = new Intl.NumberFormat(locale, { maximumFractionDigits: 20, useGrouping: false });
      // As text: from a number it would write 0.1 with all the places that a computer keeps.
      typeInto(element, writer.format(`${result}`));
    });
  };
  /** A press on a button or the scrub label would still start from the number before the sum. */
  const finishFirst = (event: React.PointerEvent): void => {
    if (sum === null || !input) return;
    event.preventDefault();
    event.stopPropagation();
    finish(input);
  };
  // Nothing to press when nothing can change.
  const showStepper = !readOnly && (stepper ?? (!isInGroup && (appearance ?? field?.appearance ?? 'form') === 'form'));

  return (
    <BaseNumberField.Root
      value={shown}
      onValueChange={(next, details) => {
        // After `cancel` it does nothing more with the old text.
        if (leaving.current === 'forget') details.cancel();
        else {
          isCorrected.current = true;
          change(next);
        }
      }}
      onValueCommitted={(next) => {
        if (leaving.current !== 'forget') onValueCommitted?.(next);
      }}
      min={min}
      max={max}
      step={step}
      smallStep={smallStep}
      largeStep={largeStep}
      format={format}
      locale={locale}
      name={name}
      form={form}
      disabled={disabled}
      readOnly={readOnly}
      required={required ?? field?.required}
      className={className}
      style={style}
      data-slot="number-field"
      data-size={controlSize}
      data-indeterminate={mixed ? '' : undefined}
    >
      <FieldFrame
        kind="number"
        input={input}
        size={size}
        appearance={appearance}
        invalid={invalid || isUnreadable}
        disabled={disabled}
        readOnly={readOnly}
        data-look={look}
      >
        {scrubLabel ? (
          <BaseNumberField.ScrubArea
            data-slot="number-field-scrub"
            onPointerDownCapture={finishFirst}
            render={(scrubProps, { scrubbing }) => <span {...scrubProps} data-dragging={scrubbing ? '' : undefined} />}
          >
            {scrubLabel}
          </BaseNumberField.ScrubArea>
        ) : null}
        <BaseNumberField.Input
          {...props}
          {...(sum === null ? undefined : { value: sum })}
          {...(invalid || isUnreadable ? { 'aria-invalid': true } : undefined)}
          ref={(element) => {
            setInput(element);
            if (typeof ref === 'function') return ref(element);
            if (ref) ref.current = element;
          }}
          data-slot="number-field-input"
          placeholder={mixed ? strings.mixed : placeholder}
          aria-roledescription={strings.numberField}
          aria-describedby={describedBy}
          onChange={(event) => {
            onChange?.(event);
            isTyped.current = true;
            const text = event.currentTarget.value;
            const isTypingSum = expression && isSum(text, locale, format);
            if (isTypingSum) event.preventBaseUIHandler();
            endSum();
            if (isTypingSum) setSum(text);
          }}
          onPaste={(event) => {
            onPaste?.(event);
            isTyped.current = true;
            if (!expression || readOnly || event.defaultPrevented) return;
            const { value: text, selectionStart, selectionEnd } = event.currentTarget;
            const pasted = event.clipboardData.getData('text/plain');
            const next = text.slice(0, selectionStart ?? 0) + pasted + text.slice(selectionEnd ?? 0);
            // The browser pastes it, and `onChange` reads it. Base UI would stop at the first operator.
            if (sum !== null || isSum(next, locale, format)) event.preventBaseUIHandler();
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            // Base UI would take an arrow for a step.
            if (isForInputMethod(event)) event.preventBaseUIHandler();
            if (readOnly || event.defaultPrevented || isForInputMethod(event)) return;
            const { key, currentTarget: element } = event;
            if (sum === null) {
              if (key === 'Enter') {
                // As when people leave the field. Another number than they typed must be seen before it is sent.
                isCorrected.current = false;
                rewrite(element, 'read');
                if (isCorrected.current) event.preventDefault();
              }
              if (expression && signs.test(key) && !event.metaKey && !event.ctrlKey) event.preventBaseUIHandler();
              return;
            }
            event.preventBaseUIHandler();
            if (key === 'Escape') {
              event.stopPropagation();
              endSum();
            }
            if (key === 'Enter' || key === 'ArrowUp' || key === 'ArrowDown') {
              // The first Enter gives the result, the next one sends the form.
              event.preventDefault();
              if (calculate(sum, locale, format) === null) setUnreadable(true);
              else {
                finish(element);
                rewrite(element, 'read');
              }
            }
          }}
          onFocus={(event) => {
            if (leaving.current) event.stopPropagation();
            else onFocus?.(event);
          }}
          onBlur={(event) => {
            if (leaving.current) {
              event.stopPropagation();
              return;
            }
            if (sum === null) {
              isTyped.current = false;
              onBlur?.(event);
              return;
            }
            // Base UI would still read the text from before the sum. It gets the same event again after the result is in.
            event.preventBaseUIHandler();
            const element = event.currentTarget;
            queueMicrotask(() => {
              finish(element);
              element.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
            });
          }}
        />
        {unit ? (
          <span id={unitId} data-slot="number-field-unit">
            {unit}
          </span>
        ) : null}
      </FieldFrame>
      {showStepper ? (
        <span data-slot="number-field-stepper" onPointerDownCapture={finishFirst}>
          <BaseNumberField.Decrement data-slot="number-field-decrease" aria-label={strings.decrease}>
            <Icon name="decrease" />
          </BaseNumberField.Decrement>
          <BaseNumberField.Increment data-slot="number-field-increase" aria-label={strings.increase}>
            <Icon name="increase" />
          </BaseNumberField.Increment>
        </span>
      ) : null}
    </BaseNumberField.Root>
  );
}
