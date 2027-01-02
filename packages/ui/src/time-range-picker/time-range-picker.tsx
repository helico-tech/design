'use client';

import * as React from 'react';
import { Button } from '../button/button';
import { ButtonGroup } from '../button-group/button-group';
import { Calendar } from '../calendar/calendar';
import type { ControlSize } from '../core/control-size';
import { type DateRange, readUnit, writeUnit } from '../core/day';
import { useDisabled } from '../core/disabled-context';
import { FieldMessage } from '../core/field-message/field-message';
import { isForInputMethod } from '../core/keys';
import { fill, useLocale } from '../core/locale';
import {
  isLonger,
  momentsOfRange,
  nameOfLength,
  nameOfRange,
  rangeUpToNow,
  shiftRange,
  type TimeRange,
  writeTimeRange,
} from '../core/time-range';
import { useControlled } from '../core/use-controlled';
import { useWallNow } from '../core/use-wall-now';
import { isBefore, momentOfText, nameOfZone, toInstant, toWallTime } from '../core/zone';
import { DateField } from '../date-field/date-field';
import { nameOfText } from '../date-field/use-date-parts';
import { DateLayer } from '../date-picker/date-layer';
import { useDesign } from '../design/provider';
import { Field } from '../field/field';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { Toggle } from '../toggle/toggle';

export interface TimeRangePreset {
  value: TimeRange;
  /** Leave it out for "Last 3 hours" in the language of the page. */
  label?: string;
}

export interface TimeRangePickerProps extends Omit<
  React.ComponentProps<'div'>,
  'children' | 'defaultValue' | 'onChange'
> {
  /** What the period is about, for people who hear the page. "Choose a period" without it. */
  label?: string;
  /**
   * `{ last: 'PT3H' }` moves on with the clock, and `{ from, to }` stays. For an address there are `writeTimeRange` and
   * `readTimeRange`, and for a server `resolveTimeRange`.
   */
  value?: TimeRange;
  defaultValue?: TimeRange;
  onValueChange?: (value: TimeRange) => void;
  presets?: readonly TimeRangePreset[];
  /** The page shows what comes in now. Give one of these two for the button. It goes off when people look at the past. */
  live?: boolean;
  defaultLive?: boolean;
  onLiveChange?: (live: boolean) => void;
  /** The longest period that people can choose, such as `P31D`. A day is one of the calendar, also when the clocks change. */
  limit?: string;
  /** How far the data goes back. No period starts before it. */
  min?: string;
  timeZone?: string;
  /** `2026-03-29T09:41`. Leave it out to follow the clock. */
  now?: string;
  /** Leave it out to follow the container. */
  size?: ControlSize;
  disabled?: boolean;
  defaultOpen?: boolean;
}

const lasts = ['PT15M', 'PT1H', 'PT3H', 'P1D', 'P7D', 'P30D'];
const usual: readonly TimeRangePreset[] = lasts.map((last) => ({ value: { last } }));

/**
 * The period that a whole page shows: the last 3 hours, or from one time to another, with a step back and forward. For a value
 * of a form use `DateRangePicker`.
 */
export function TimeRangePicker({
  label,
  value: valueProp,
  defaultValue = usual[1]!.value,
  onValueChange,
  presets = usual,
  live: liveProp,
  defaultLive = false,
  onLiveChange,
  limit,
  min,
  timeZone: ownTimeZone,
  now: nowProp,
  size,
  disabled: ownDisabled,
  defaultOpen = false,
  ...props
}: TimeRangePickerProps): React.ReactElement {
  const { strings, timeZone: pageTimeZone } = useDesign();
  const locale = useLocale();
  const timeZone = ownTimeZone ?? pageTimeZone;
  const now = useWallNow(nowProp, timeZone);
  const disabled = useDisabled(ownDisabled);
  const [value, setValue] = useControlled(valueProp, defaultValue, onValueChange);
  const [live, setLive] = useControlled(liveProp, defaultLive, onLiveChange);
  const [isOpen, setOpen] = React.useState(defaultOpen);
  const [said, setSaid] = React.useState('');

  const isMoving = 'last' in value;
  const nameOf = (range: TimeRange): string =>
    'last' in range
      ? (presets.find((preset) => preset.label && writeTimeRange(preset.value) === range.last)?.label ??
        fill(strings.rangeLast, { length: nameOfLength(range.last, locale) }))
      : nameOfRange(range, locale, now, timeZone);
  const moment = Date.parse((now && toInstant(now, timeZone)) || '');
  const hasClock = !Number.isNaN(moment);

  /** Why a quick choice is off. */
  const problemOf = (range: TimeRange): string => {
    if (!hasClock) return '';
    const moments = momentsOfRange(range, moment, timeZone);
    if (!moments) return strings.dateWrong;
    if (limit && isLonger(range, limit, moment, timeZone))
      return fill(strings.rangeTooLong, { length: nameOfLength(limit, locale) });
    const isEarly = min !== undefined && moments.from < (momentOfText(min, timeZone) ?? moments.from);
    return isEarly ? fill(strings.dateEarly, { date: nameOfText(min, 'minute', locale, '') }) : '';
  };

  const change = (next: TimeRange): void => {
    setValue(next);
    if (!('last' in next) && live) setLive(false);
  };
  const shift = (step: -1 | 1): void => {
    const next = hasClock ? shiftRange(value, step, moment, timeZone, min) : null;
    if (!next) return;
    change(next);
    // The focus stays on the arrow, so nobody would hear where it went.
    setSaid(nameOf(next));
  };
  const canGoBack = hasClock && shiftRange(value, -1, moment, timeZone, min) !== null;
  const canGoOn = hasClock && shiftRange(value, 1, moment, timeZone) !== null;

  return (
    <div {...props} data-slot="time-range-picker">
      <ButtonGroup label={label ?? strings.rangeChoose}>
        <IconButton
          variant="secondary"
          size={size}
          label={strings.rangeBack}
          icon={<Icon name="back" />}
          disabled={disabled || !canGoBack}
          focusableWhenDisabled
          onClick={() => shift(-1)}
        />
        <DateLayer
          label={strings.rangeChoose}
          align="start"
          open={isOpen && !disabled}
          onOpenChange={setOpen}
          trigger={
            <Button size={size} disabled={disabled} iconEnd={<Icon name="selectArrow" />}>
              {nameOf(value)}
            </Button>
          }
          presets={presets.map((preset) => ({
            label: preset.label ?? nameOf(preset.value),
            isOn: writeTimeRange(preset.value) === writeTimeRange(value),
            problem: problemOf(preset.value),
            onPress: () => {
              change(preset.value);
              setOpen(false);
            },
          }))}
        >
          <OwnRange
            value={value}
            moment={hasClock ? moment : null}
            now={now}
            timeZone={timeZone}
            limit={limit}
            min={min}
            onApply={(range) => {
              change(range);
              setOpen(false);
            }}
          />
        </DateLayer>
        <IconButton
          variant="secondary"
          size={size}
          label={strings.rangeForward}
          icon={<Icon name="forward" />}
          disabled={disabled || !canGoOn}
          focusableWhenDisabled
          onClick={() => shift(1)}
        />
        {liveProp !== undefined || onLiveChange !== undefined || defaultLive ? (
          <Toggle
            size={size}
            label={strings.rangeLive}
            showLabel
            pressed={live && isMoving}
            disabled={disabled || !hasClock}
            onPressedChange={(next) => {
              if (next && !isMoving) setValue(rangeUpToNow(value, moment, timeZone));
              setLive(next);
            }}
          />
        ) : null}
      </ButtonGroup>
      <output data-visually-hidden="">{said}</output>
    </div>
  );
}

interface OwnRangeProps extends Pick<TimeRangePickerProps, 'limit' | 'min' | 'now' | 'timeZone'> {
  value: TimeRange;
  /** `null` until the clock is known. */
  moment: number | null;
  onApply: (range: TimeRange) => void;
}

type Ends = readonly [from: string | null, to: string | null];

/** The last day of a period. At midnight it ended the day before. */
function lastDayOf(to: string): string {
  const day = readUnit(to.slice(0, 10), 'day');
  return day !== null && to.slice(10, 16) === 'T00:00' ? writeUnit(day - 1, 'day') : to.slice(0, 10);
}

/** Two days with their times, for a period of their own. They follow the one that the page shows until people change them. */
function OwnRange({ value, moment, now, timeZone, limit, min, onApply }: OwnRangeProps): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const own = React.useRef<HTMLDivElement>(null);
  const [changed, setEnds] = React.useState<Ends | null>(null);
  const moments = moment === null ? null : momentsOfRange(value, moment, timeZone);
  const [from, to]: Ends =
    changed ?? (moments ? [toWallTime(moments.from, timeZone), toWallTime(moments.to, timeZone)] : [null, null]);
  const [isTried, setTried] = React.useState(false);
  const messageId = React.useId();
  const problem = ((): string => {
    if (!from || !to) return strings.dateIncomplete;
    if (!isBefore(from, to, timeZone)) return strings.dateOrder;
    if (limit && moment !== null && isLonger({ from, to }, limit, moment, timeZone))
      return fill(strings.rangeTooLong, { length: nameOfLength(limit, locale) });
    return '';
  })();
  const apply = (): void => {
    // A field that is wrong gets the focus, and says why. As a form does it.
    const wrong = [...(own.current?.querySelectorAll('input') ?? [])].find(({ validity }) => !validity.valid);
    if (wrong) {
      wrong.focus();
      return;
    }
    setTried(true);
    if (from && to && problem === '') onApply({ from, to });
  };
  // Enter also ends the part that people type in, and the field then draws again before this div hears the key.
  const latest = React.useRef(apply);
  React.useLayoutEffect(() => {
    latest.current = apply;
  });
  /** Midnight, or the first time of a day on which the clocks skip it. */
  const startOf = (day: string): string => toWallTime(toInstant(`${day}T00:00`, timeZone) ?? '', timeZone) ?? '';
  const chooseDays = (days: DateRange): void => {
    const start = startOf(days.from);
    setEnds([
      min?.includes('T') && isBefore(start, min, timeZone) ? min : start,
      startOf(writeUnit(readUnit(days.to, 'day')! + 1, 'day')),
    ]);
  };
  const field = (end: 'from' | 'to'): React.ReactElement => (
    <Field label={end === 'from' ? strings.dateFrom : strings.dateTo}>
      <DateField
        granularity="minute"
        value={end === 'from' ? from : to}
        min={min}
        now={now}
        timeZone={timeZone}
        onValueChange={(next) => setEnds(end === 'from' ? [next, to] : [from, next])}
      />
    </Field>
  );
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Enter in one of its fields is the button.
    <div
      ref={own}
      data-slot="time-range-picker-own"
      onKeyDown={(event) => {
        if (event.key !== 'Enter' || isForInputMethod(event) || !(event.target instanceof HTMLInputElement)) return;
        event.preventDefault();
        latest.current();
      }}
    >
      <Calendar
        mode="range"
        aria-label={strings.rangeChoose}
        min={min?.slice(0, 10)}
        max={now?.slice(0, 10)}
        now={now}
        timeZone={timeZone}
        defaultMonth={to?.slice(0, 7)}
        value={from && to && isBefore(from, to, timeZone) ? { from: from.slice(0, 10), to: lastDayOf(to) } : null}
        // Whole days: until the midnight after the last one.
        onValueChange={(days) => days && chooseDays(days)}
      />
      {field('from')}
      {field('to')}
      {moment === null ? null : (
        <div data-slot="time-range-picker-zone">
          {fill(strings.timeZoneNote, { zone: nameOfZone(timeZone, moment, locale) })}
        </div>
      )}
      <FieldMessage id={messageId} text={isTried ? problem : ''} obstacle={problem} />
      <Button variant="primary" aria-describedby={isTried && problem ? messageId : undefined} onClick={apply}>
        {strings.rangeApply}
      </Button>
    </div>
  );
}
