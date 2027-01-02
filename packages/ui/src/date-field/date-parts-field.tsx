'use client';

import * as React from 'react';
import { useDisabled } from '../core/disabled-context';
import type { DisabledDates } from '../core/day';
import { FieldMessage } from '../core/field-message/field-message';
import { FieldValue } from '../core/field-value';
import { useFormReset } from '../core/use-form-reset';
import { FieldContext } from '../field/field-context';
import { FieldFrame, type FieldFrameOptions } from '../field-frame/field-frame';
import { useDescribedBy } from '../field-frame/input-group-context';
import { InputGroup, InputGroupAddon } from '../input-group/input-group';
import { DatePartsInput, focusParts, inputsIn } from './date-parts';
import { type DateParts, type DatePartsOptions, useDateParts } from './use-date-parts';

/** What `DateField`, `TimeField` and `DatePicker` have in common. */
export interface DateFieldCommonProps
  extends
    Omit<React.ComponentProps<'div'>, 'children' | 'className' | 'defaultValue' | 'onChange' | 'style'>,
    FieldFrameOptions {
  value?: string | null;
  defaultValue?: string | null;
  /** `null` until every part is there, and for a date or time that does not exist. */
  onValueChange?: (value: string | null) => void;
  /** The zone of the clock on the wall. Leave it out to follow the `DesignProvider`. */
  timeZone?: string;
  /** `2026-03-29T09:41`: where the arrow keys start in an empty part. Leave it out to follow the clock. */
  now?: string;
  /** Reads a paste in words of the app, such as "tomorrow", and returns a value. `null` leaves it to the field. */
  parse?: (text: string) => string | null;
  /** Name in a submitted form. In a `Field` with a `name` it is not needed. */
  name?: string;
  required?: boolean;
}

/** The name differs, because `disabled` of a field is the whole field. */
export interface DisabledDatesProps {
  /** Days that people cannot choose: a list, or a function that gets a value. `2026-12` in a list is all of December. */
  disabledDates?: DisabledDates;
}

export interface DatePartsFieldProps
  extends DateFieldCommonProps, DisabledDatesProps, Pick<DatePartsOptions, 'date' | 'max' | 'min' | 'step' | 'unit'> {
  slot: 'date-field' | 'date-picker' | 'time-field';
  /** After the parts, in the same frame. It finds them in `DatePartsContext`. */
  end?: React.ReactNode;
}

/** For a calendar or a list beside the parts. `null` outside of a date field. */
export const DatePartsContext: React.Context<{ state: DateParts; isBlocked: boolean } | null> = React.createContext<{
  state: DateParts;
  isBlocked: boolean;
} | null>(null);

/** A date or time in a frame, with its message and its part of a form. Not for apps. */
export function DatePartsField({
  slot,
  unit,
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  step,
  date,
  disabledDates,
  timeZone,
  now,
  parse,
  name,
  required: ownRequired,
  end,
  size,
  appearance,
  invalid = false,
  disabled: ownDisabled,
  readOnly = false,
  className,
  style,
  'data-look': look,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  'aria-describedby': ownDescribedBy,
  ref,
  ...props
}: DatePartsFieldProps): React.ReactElement {
  const field = React.useContext(FieldContext);
  const disabled = useDisabled(ownDisabled || field?.disabled);
  const required = ownRequired ?? field?.required ?? false;
  const state = useDateParts({
    unit,
    value,
    defaultValue,
    onValueChange,
    min,
    max,
    step,
    date,
    disabled: disabledDates,
    timeZone,
    now,
    parse,
  });
  const messageId = React.useId();
  const describedBy = useDescribedBy(ownDescribedBy, state.message !== '' && messageId);
  const [parts, setParts] = React.useState<HTMLDivElement | null>(null);
  const [input, setInput] = React.useState<HTMLInputElement | null>(null);
  useFormReset(input, state.reset);
  const inputs = parts ? inputsIn(parts) : [];
  const isWrong = invalid || state.message !== '';

  return (
    <div {...props} ref={ref} data-slot={slot}>
      <FieldValue
        value={state.sent}
        name={name}
        required={required}
        disabled={disabled}
        // What people can only read, they cannot repair.
        obstacle={readOnly ? '' : state.obstacle}
        focus={() => {
          state.leave();
          focusParts(parts);
        }}
        inputRef={setInput}
      >
        {(group, hiddenInput) => {
          const isInvalid = isWrong || group.invalid;
          const frame = (
            <FieldFrame
              kind="text"
              input={
                inputs.find((_, index) => state.values[state.layout.parts[index]!] === undefined) ?? inputs[0] ?? null
              }
              size={size}
              appearance={appearance}
              invalid={isInvalid}
              disabled={disabled}
              readOnly={readOnly}
              {...(end ? {} : { className, style })}
              data-look={look}
            >
              <DatePartsInput
                ref={setParts}
                state={state}
                isDisabled={disabled}
                isReadOnly={readOnly}
                isRequired={required}
                isInvalid={isInvalid}
                aria-label={label}
                aria-labelledby={label === undefined ? (labelledBy ?? group.labelledBy) : undefined}
                aria-describedby={[describedBy, group.describedBy].filter(Boolean).join(' ') || undefined}
                onEnter={group.onFocus}
                onLeave={group.onBlur}
              />
            </FieldFrame>
          );
          return (
            <>
              {hiddenInput}
              {end ? (
                <InputGroup size={size} appearance={appearance} className={className} style={style}>
                  {frame}
                  <InputGroupAddon>
                    <DatePartsContext value={{ state, isBlocked: disabled || readOnly }}>{end}</DatePartsContext>
                  </InputGroupAddon>
                </InputGroup>
              ) : (
                frame
              )}
            </>
          );
        }}
      </FieldValue>
      <FieldMessage id={messageId} text={state.message} obstacle={state.obstacle} />
    </div>
  );
}
