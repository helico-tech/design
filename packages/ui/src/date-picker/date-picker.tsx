'use client';

import * as React from 'react';
import { Calendar, type CalendarSingleProps } from '../calendar/calendar';
import type { DateUnit } from '../core/day';
import { type DatePart, dateUnitOf, hasTime, partsOfText, textOfParts, type TextUnit } from '../core/date-text';
import { useControlled } from '../core/use-controlled';
import { useWallNow } from '../core/use-wall-now';
import {
  type DateFieldCommonProps,
  DatePartsContext,
  DatePartsField,
  type DisabledDatesProps,
} from '../date-field/date-parts-field';
import { useDesign } from '../design/provider';
import { Field } from '../field/field';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { TimeField } from '../time-field/time-field';
import { DateLayer, isOpenKey } from './date-layer';

export interface DatePreset {
  /** "Tomorrow". */
  label: string;
  /** A value, or a function of now, which is `2026-03-29T09:41`. */
  value: string | ((now: string) => string);
}

/** What the calendar in a picker takes from the app. */
export type PickerCalendarProps = Pick<CalendarSingleProps, 'marks' | 'onMonthChange' | 'weekNumbers' | 'weekStartsOn'>;

export interface DatePickerProps extends DateFieldCommonProps, DisabledDatesProps, PickerCalendarProps {
  /** As in `DateField`. With `hour` and `minute` there is a `TimeField` under the calendar. */
  granularity?: DateUnit | 'hour' | 'minute';
  /** The first and the last one that is right. The calendar does not offer the others, and a typed one is an error. */
  min?: string;
  max?: string;
  /** Quick choices beside the calendar. */
  presets?: readonly DatePreset[];
  /** Minutes between two times of the arrow keys. */
  step?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * A date that people type or look up: a `DateField` with a button that opens a `Calendar`. Alt and the down arrow open it too.
 * For a date that everybody knows by heart `DateField` is enough, for two days use `DateRangePicker`. Put it in a `Field`, or
 * give it `aria-label`.
 */
export function DatePicker({
  granularity = 'day',
  presets,
  marks,
  onMonthChange,
  weekNumbers,
  weekStartsOn,
  open,
  defaultOpen = false,
  onOpenChange,
  ...props
}: DatePickerProps): React.ReactElement {
  const [isOpen, setOpen] = useControlled(open, defaultOpen, onOpenChange);
  return (
    <DatePartsField
      {...props}
      slot="date-picker"
      unit={granularity}
      onKeyDown={(event) => {
        props.onKeyDown?.(event);
        if (!isOpenKey(event)) return;
        event.preventDefault();
        if (!props.disabled && !props.readOnly) setOpen(true);
      }}
      end={
        <PickerLayer
          {...props}
          granularity={granularity}
          presets={presets}
          calendar={{ marks, onMonthChange, weekNumbers, weekStartsOn }}
          isOpen={isOpen}
          setOpen={setOpen}
        />
      }
    />
  );
}

interface PickerLayerProps extends Pick<
  DatePickerProps,
  'disabledDates' | 'max' | 'min' | 'now' | 'presets' | 'step' | 'timeZone'
> {
  granularity: NonNullable<DatePickerProps['granularity']>;
  calendar: PickerCalendarProps;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
}

const none: readonly never[] = [];
const timeOn = (limit: string | undefined, day: string | null): string | undefined =>
  limit?.includes('T') && limit.slice(0, 10) === day ? limit.slice(11, 16) : undefined;
const isClock = (part: DatePart): boolean => part === 'hour' || part === 'minute' || part === 'period';

function PickerLayer({
  granularity,
  presets = none,
  calendar,
  isOpen,
  setOpen,
  min,
  max,
  disabledDates,
  now: nowProp,
  timeZone,
  step,
}: PickerLayerProps): React.ReactElement | null {
  const { strings, timeZone: pageTimeZone } = useDesign();
  const now = useWallNow(nowProp, timeZone ?? pageTimeZone);
  const parts = React.useContext(DatePartsContext);
  if (!parts) return null;
  const { state, isBlocked } = parts;
  const unit = dateUnitOf(granularity) ?? 'day';
  const is12 = state.layout.periods !== null;
  // The calendar and the time know their own half, also when the other one is still empty.
  const pick = (wanted: boolean): readonly DatePart[] => state.layout.parts.filter((part) => isClock(part) === wanted);
  const textOf = (half: readonly DatePart[], of: TextUnit): string | null =>
    textOfParts(Object.fromEntries(half.map((part) => [part, state.values[part]])), of, half).text;
  const day = textOf(pick(false), unit);

  return (
    <DateLayer
      label={strings.dateChoose}
      trigger={
        <IconButton label={strings.dateChoose} icon={<Icon name="calendar" />} tooltip={false} disabled={isBlocked} />
      }
      open={isOpen && !isBlocked}
      onOpenChange={setOpen}
      presets={presets.map(({ label, value }) => {
        const own = typeof value === 'string' ? value : now === undefined ? null : value(now);
        return {
          label,
          isOn: own !== null && own === state.value,
          problem: own === null ? undefined : state.problemWith(own),
          onPress: () => {
            if (own === null) return;
            state.setParts(partsOfText(own, granularity, is12));
            setOpen(false);
          },
        };
      })}
    >
      <Calendar
        {...calendar}
        aria-label={strings.dateChoose}
        granularity={unit}
        min={min?.slice(0, 10)}
        max={max?.slice(0, 10)}
        disabled={disabledDates}
        now={now}
        timeZone={timeZone}
        value={day}
        onValueChange={(next) => {
          if (next === null) return;
          state.setParts(partsOfText(next, granularity, is12));
          // With a time people are not done yet.
          if (!hasTime(granularity)) setOpen(false);
        }}
      />
      {hasTime(granularity) ? (
        <Field label={strings.dateTime} orientation="horizontal">
          <TimeField
            value={textOf(pick(true), 'time')}
            step={step}
            // On the day of a limit its time is the limit, and the time itself says what is wrong.
            min={timeOn(min, day)}
            max={timeOn(max, day)}
            date={day ?? undefined}
            timeZone={timeZone}
            now={now}
            onValueChange={(next) => {
              const { hour, minute, period } = partsOfText(next, 'time', is12);
              state.setParts({ hour, period, ...(granularity === 'minute' ? { minute } : {}) });
            }}
          />
        </Field>
      ) : null}
    </DateLayer>
  );
}
