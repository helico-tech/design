'use client';

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- A `fieldset` has a layout of its own. */
/* oxlint-disable jsx-a11y/no-noninteractive-element-interactions -- The group only hears where the focus is. */

import * as React from 'react';
import { Calendar } from '../calendar/calendar';
import { type DateRange, type DisabledDates } from '../core/day';
import { useDisabled } from '../core/disabled-context';
import { FieldMessage } from '../core/field-message/field-message';
import { FieldValue } from '../core/field-value';
import { useControlled, useFormValue } from '../core/use-controlled';
import { useDraft } from '../core/use-draft';
import { useFormReset } from '../core/use-form-reset';
import { usePhone } from '../core/use-phone';
import { useWallNow } from '../core/use-wall-now';
import { DatePartsInput, focusParts, inputsIn } from '../date-field/date-parts';
import { type DateParts, useDateParts } from '../date-field/use-date-parts';
import { DateLayer, isOpenKey } from '../date-picker/date-layer';
import type { PickerCalendarProps } from '../date-picker/date-picker';
import { useDesign } from '../design/provider';
import { FieldContext } from '../field/field-context';
import { FieldFrame, type FieldFrameOptions } from '../field-frame/field-frame';
import { useDescribedBy } from '../field-frame/input-group-context';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { InputGroup, InputGroupAddon } from '../input-group/input-group';

export interface DateRangePreset {
  /** "Last month". */
  label: string;
  /** A range, or a function of now, which is `2026-03-29T09:41`. */
  value: DateRange | ((now: string) => DateRange);
}

export interface DateRangePickerProps
  extends
    Omit<React.ComponentProps<'div'>, 'children' | 'className' | 'defaultValue' | 'onChange' | 'style'>,
    FieldFrameOptions,
    PickerCalendarProps {
  /** Both days are in it: `{ from: '2026-03-29', to: '2026-04-05' }`. */
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  /** `null` until both days are there, and when the last one is before the first. */
  onValueChange?: (value: DateRange | null) => void;
  /** Quick choices beside the calendar. */
  presets?: readonly DateRangePreset[];
  /** The first and the last day that are right. */
  min?: string;
  max?: string;
  /** Days that people cannot choose as one of the two. Look at the days between them yourself when that is wrong. */
  disabledDates?: DisabledDates;
  /** How many months stand side by side. On a phone it is always one. */
  months?: 1 | 2;
  /** Where today is. Leave it out to follow the `DesignProvider`. */
  timeZone?: string;
  /** `2026-03-29T09:41`. Leave it out to follow the clock. */
  now?: string;
  /** Name in a submitted form, where the range is one text: `2026-03-29/2026-04-05`. */
  name?: string;
  required?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

interface Halves {
  from: string | null;
  to: string | null;
}

const none: readonly never[] = [];
const textOf = (range: DateRange | null | undefined): string | null | undefined =>
  range ? `${range.from}/${range.to}` : range;
const halvesOf = (text: string | null): Halves => {
  const [from = null, to = null] = text?.split('/') ?? [];
  return { from, to };
};

/**
 * The first and the last day of something, typed or chosen in one calendar. For the period that a page shows, such as "Last
 * 3 hours", use `TimeRangePicker`. Put it in a `Field`, or give it `aria-label`.
 */
export function DateRangePicker({
  value: valueProp,
  defaultValue,
  onValueChange,
  presets = none,
  min,
  max,
  disabledDates,
  months = 2,
  marks,
  onMonthChange,
  weekNumbers,
  weekStartsOn,
  timeZone: ownTimeZone,
  now: nowProp,
  name,
  required: ownRequired,
  open,
  defaultOpen = false,
  onOpenChange,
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
}: DateRangePickerProps): React.ReactElement {
  const { strings, timeZone: pageTimeZone } = useDesign();
  const now = useWallNow(nowProp, ownTimeZone ?? pageTimeZone);
  const isPhone = usePhone();
  const field = React.useContext(FieldContext);
  const disabled = useDisabled(ownDisabled || field?.disabled);
  const isBlocked = disabled || readOnly;
  const required = ownRequired ?? field?.required ?? false;
  const [isOpen, setOpen] = useControlled(open, defaultOpen, onOpenChange);
  const [isLeft, setLeft] = React.useState(false);
  const [fields, setFields] = React.useState<HTMLDivElement | null>(null);
  const [input, setInput] = React.useState<HTMLInputElement | null>(null);

  const [value, setValue, resetValue] = useFormValue<string | null>(
    textOf(valueProp),
    textOf(defaultValue),
    null,
    (next) => {
      const { from, to } = halvesOf(next);
      onValueChange?.(from && to ? { from, to } : null);
    },
  );
  const [draft, hold, forget] = useDraft<Halves>(value);
  const halves = draft ?? halvesOf(value);
  const change = (next: Halves): void => {
    // As text they stand in the order of time.
    const text = next.from && next.to && next.from <= next.to ? `${next.from}/${next.to}` : null;
    hold(next, text);
    setValue(text);
  };

  const common = { unit: 'day', min, max, disabled: disabledDates, timeZone: ownTimeZone, now: nowProp } as const;
  const from = useDateParts({
    ...common,
    value: halves.from,
    onValueChange: (next) => change({ ...halves, from: next }),
  });
  const to = useDateParts({ ...common, value: halves.to, onValueChange: (next) => change({ ...halves, to: next }) });
  useFormReset(input, () => {
    forget();
    from.reset();
    to.reset();
    setLeft(false);
    resetValue();
  });

  const isHalf = from.isEmpty !== to.isEmpty;
  const isTurned = halves.from !== null && halves.to !== null && halves.from > halves.to;
  const together = isTurned ? strings.dateOrder : isHalf ? strings.dateIncomplete : '';
  const obstacle = from.obstacle || to.obstacle || together;
  const message = from.message || to.message || (isTurned || isLeft ? together : '');
  const messageId = React.useId();
  const describedBy = useDescribedBy(ownDescribedBy, message !== '' && messageId);
  const isWrong = invalid || message !== '';

  const choose = (range: DateRange): void => {
    change(range);
    setOpen(false);
  };
  const halfAt = (index: number): Element | null =>
    fields?.querySelectorAll('[data-slot="date-field-parts"]')[index] ?? null;
  const drawHalf = (state: DateParts, index: 0 | 1, isInvalid: boolean): React.ReactElement => (
    <DatePartsInput
      state={state}
      aria-label={index === 0 ? strings.dateFrom : strings.dateTo}
      isDisabled={disabled}
      isReadOnly={readOnly}
      isRequired={required}
      isInvalid={isInvalid || state.message !== ''}
      onEdge={(step) => {
        const next = halfAt(index + step);
        // Back is to the year, as from one part to the one before.
        if (next && step === -1) inputsIn(next).at(-1)?.focus();
        else focusParts(next);
      }}
    />
  );

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- It hears the keys of its fields.
    <div
      {...props}
      ref={ref}
      data-slot="date-range-picker"
      onKeyDown={(event) => {
        props.onKeyDown?.(event);
        if (!isOpenKey(event)) return;
        event.preventDefault();
        if (!isBlocked) setOpen(true);
      }}
    >
      <FieldValue
        // A value of the app that cannot be never goes out.
        value={value !== null && from.sent && to.sent && !isTurned ? value : ''}
        name={name}
        required={required}
        disabled={disabled}
        obstacle={readOnly ? '' : obstacle}
        focus={() => {
          setLeft(true);
          from.leave();
          to.leave();
          focusParts(halfAt(from.obstacle || from.isEmpty ? 0 : to.obstacle || to.isEmpty ? 1 : 0));
        }}
        inputRef={setInput}
      >
        {(group, hiddenInput) => (
          <>
            {hiddenInput}
            <InputGroup size={size} appearance={appearance} className={className} style={style}>
              <FieldFrame
                kind="text"
                input={fields?.querySelector('input') ?? null}
                invalid={isWrong || group.invalid}
                disabled={disabled}
                readOnly={readOnly}
                data-look={look}
              >
                <div
                  ref={setFields}
                  role="group"
                  aria-label={label}
                  aria-labelledby={label === undefined ? (labelledBy ?? group.labelledBy) : undefined}
                  aria-describedby={[describedBy, group.describedBy].filter(Boolean).join(' ') || undefined}
                  data-slot="date-range-picker-fields"
                  onFocus={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) group.onFocus();
                  }}
                  onBlur={(event) => {
                    if (event.currentTarget.contains(event.relatedTarget)) return;
                    setLeft(true);
                    group.onBlur();
                  }}
                >
                  {drawHalf(from, 0, invalid || group.invalid)}
                  <span data-slot="date-range-picker-separator" aria-hidden="true">
                    –
                  </span>
                  {drawHalf(to, 1, invalid || group.invalid)}
                </div>
              </FieldFrame>
              <InputGroupAddon>
                <DateLayer
                  label={strings.rangeChoose}
                  trigger={
                    <IconButton
                      label={strings.rangeChoose}
                      icon={<Icon name="calendar" />}
                      tooltip={false}
                      disabled={isBlocked}
                    />
                  }
                  open={isOpen && !isBlocked}
                  onOpenChange={setOpen}
                  presets={presets.map((preset) => {
                    const own =
                      typeof preset.value === 'function'
                        ? now === undefined
                          ? null
                          : preset.value(now)
                        : preset.value;
                    return {
                      label: preset.label,
                      isOn: own !== null && textOf(own) === value,
                      problem: own
                        ? from.problemWith(own.from) ||
                          to.problemWith(own.to) ||
                          (own.from > own.to ? strings.dateOrder : '')
                        : undefined,
                      onPress: () => own && choose(own),
                    };
                  })}
                >
                  <Calendar
                    mode="range"
                    aria-label={strings.rangeChoose}
                    months={isPhone ? 1 : months}
                    marks={marks}
                    onMonthChange={onMonthChange}
                    weekNumbers={weekNumbers}
                    weekStartsOn={weekStartsOn}
                    min={min}
                    max={max}
                    disabled={disabledDates}
                    now={now}
                    timeZone={ownTimeZone}
                    defaultMonth={(halves.from ?? halves.to)?.slice(0, 7)}
                    value={halves.from && halves.to && !isTurned ? { from: halves.from, to: halves.to } : null}
                    onValueChange={(next) => next && choose(next)}
                  />
                </DateLayer>
              </InputGroupAddon>
            </InputGroup>
          </>
        )}
      </FieldValue>
      <FieldMessage id={messageId} text={message} obstacle={obstacle} />
    </div>
  );
}
