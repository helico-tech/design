import * as React from 'react';
import { type DisabledDates, nameOfUnit, offIn, readUnit, spanOf, unitOfDay, writeDay } from '../core/day';
import {
  type DateLayout,
  type DatePart,
  dateUnitOf,
  hasTime,
  highestOf,
  layoutOf,
  lowestOf,
  partsOfText,
  type PartValues,
  readPasted,
  textOfParts,
  type TextUnit,
} from '../core/date-text';
import { dateFormatter, fill, useLocale } from '../core/locale';
import { useFormValue } from '../core/use-controlled';
import { useDraft } from '../core/use-draft';
import { useWallNow } from '../core/use-wall-now';
import { hasOffset, isBefore, momentOfText, momentsOf, readWall, shortZone, toWallTime } from '../core/zone';
import { useDesign } from '../design/provider';
import type { UiStrings } from '../design/strings';

export interface DatePartsOptions {
  unit: TextUnit;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  min?: string;
  max?: string;
  disabled?: DisabledDates;
  /** Minutes between two values of the arrow keys. They count from `min`. */
  step?: number;
  /** The day of a `time`, to know the hour that the clocks skip. */
  date?: string;
  timeZone?: string;
  now?: string;
  parse?: (text: string) => string | null;
}

export interface DateParts {
  layout: DateLayout;
  values: PartValues;
  value: string | null;
  /** What a form sends: the value, or nothing for a value of the app that cannot be. */
  sent: string;
  /** The word for the zone, only for the second time of an hour that comes twice. */
  zone: string;
  /** Another number after each reset: then nothing counts that people have typed. */
  round: number;
  /** What would be wrong with another value, such as a quick choice. Empty when it is right. */
  problemWith: (text: string) => string;
  /** From a calendar or a list: all parts at once. */
  choose: (value: string | null) => void;
  /** Some parts at once, such as a day without its time. */
  setParts: (parts: PartValues) => void;
  /** `undefined` takes the part away. */
  setPart: (part: DatePart, value: number | undefined) => void;
  spin: (part: DatePart, step: number, isLarge: boolean) => void;
  /** Says whether it was a date. */
  paste: (text: string) => boolean;
  forgetDraft: () => void;
  reset: () => void;
  isEmpty: boolean;
  /** What is wrong, also before people are done. A form does not go out with it. */
  obstacle: string;
  /** What people see of it now. */
  message: string;
  /** People left the field, or sent the form. */
  leave: () => void;
}

const largeSteps: Readonly<Record<DatePart, number>> = {
  year: 5,
  quarter: 1,
  month: 3,
  day: 7,
  hour: 6,
  minute: 15,
  period: 1,
};

/** The state of one date or time that people type in parts. `DateField` draws one of them and `DateRangePicker` two. */
export function useDateParts({
  unit,
  value: valueProp,
  defaultValue,
  onValueChange,
  min,
  max,
  disabled,
  step = 1,
  date,
  timeZone: ownTimeZone,
  now: nowProp,
  parse,
}: DatePartsOptions): DateParts {
  const { strings, timeZone: pageTimeZone } = useDesign();
  const locale = useLocale();
  const timeZone = ownTimeZone ?? pageTimeZone;
  const now = useWallNow(nowProp, timeZone);
  const layout = layoutOf(unit, locale, strings.quarterName);
  const is12 = layout.periods !== null;
  const [value, setValue, resetValue] = useFormValue<string | null>(valueProp, defaultValue, null, onValueChange);
  const [draft, hold, forget, stands] = useDraft<PartValues>(value);
  const [refused, setRefused] = React.useState('');
  const [isLeft, setLeft] = React.useState(false);

  const [round, setRound] = React.useState(0);

  const given = partsOfText(value, unit, is12);
  const values = draft ?? given;
  const isClockKnown = now !== undefined || timeZone !== undefined;

  const change = (wanted: PartValues): void => {
    const next = keepOffset(wanted, unit, layout.parts, timeZone);
    const { text } = textOfParts(next, unit, layout.parts);
    setRefused('');
    hold(next, text);
    setValue(text);
  };
  const setPart = (part: DatePart, next: number | undefined): void => {
    if (next !== values[part]) change({ ...values, [part]: next });
  };

  const { state, text } = textOfParts(values, unit, layout.parts);
  const rules = { unit, min, max, disabled, date, timeZone, isClockKnown };
  const nameOf = (limit: string): string => nameOfText(limit, unit, locale, strings.quarterName);
  const problemIn = (one: ReturnType<typeof textOfParts>): string => {
    if (one.state === 'empty') return '';
    if (one.state === 'wrongDate') return strings.dateWrong;
    if (one.state === 'wrongTime') return strings.timeWrong;
    if (one.text === null) return strings.dateIncomplete;
    return problemOf(one.text, rules, strings, nameOf) ?? '';
  };
  // The app gave something that is no date at all.
  const isUnreadable = draft === null && value !== null && state === 'empty';
  const obstacle =
    refused || (isUnreadable ? fill(strings.dateUnreadable, { text: value.slice(0, 40) }) : problemIn({ state, text }));
  const isPossible =
    textOfParts(given, unit, layout.parts).text !== null && (value === null || !clockProblem(value, rules, strings));

  return {
    layout,
    values,
    value,
    sent: value !== null && isPossible ? value : '',
    zone: text && hasOffset(text) && isClockKnown ? shortZone(timeZone, momentOfText(text, timeZone) ?? 0, locale) : '',
    round,
    problemWith: (one) => {
      const found = textOfParts(partsOfText(one, unit, is12), unit, layout.parts);
      // A day without a time leaves the time there is.
      if (found.state === 'incomplete') return '';
      return found.state === 'empty' ? strings.dateWrong : problemIn(found);
    },
    choose: (next) => {
      forget();
      setRefused('');
      setValue(next);
    },
    setParts: (parts) => change({ ...values, ...parts }),
    setPart,
    spin: (part, direction, isLarge) => {
      const known = values[part];
      const lowest = lowestOf(part, is12);
      const highest = highestOf(part, is12, values);
      const start = known ?? partsOfNow(now, is12)[part] ?? lowest;
      const hour = is12
        ? values.hour !== undefined && values.period !== undefined
          ? (values.hour % 12) + values.period * 12
          : undefined
        : values.hour;
      if (part === 'minute' && step >= 2 && hour !== undefined) {
        const day =
          unit === 'time' ? '' : (textOfParts({ ...values, hour: 0, minute: 0 }, 'day', daysOnly).text ?? '-');
        const time = nextTime(hour * 60 + start, {
          step: Math.floor(step),
          direction,
          isLarge,
          isKnown: known !== undefined,
          first: minutesOn(min, day) ?? 0,
          last: minutesOn(max, day) ?? 1439,
        });
        change({ ...values, ...partsOfText(time, 'time', is12) });
        return;
      }
      const size = part === 'minute' ? Math.max(step, isLarge ? largeSteps.minute : 1) : isLarge ? largeSteps[part] : 1;
      // The first press shows where the clock is. In steps, the ones before and after a time that lies between two of them.
      let next = start;
      if (part === 'minute' && size > 1)
        next =
          direction > 0
            ? (Math.floor(start / size) + (known === undefined ? 0 : 1)) * size
            : (Math.ceil(start / size) - 1) * size;
      else if (known !== undefined) next = start + direction * size;
      const count = highest - lowest + 1;
      if (part === 'year') next = Math.min(Math.max(next, lowest), highest);
      else next = ((((next - lowest) % count) + count) % count) + lowest;
      setPart(part, next);
    },
    paste: (pasted) => {
      const own = parse?.(pasted);
      const read = own ? partsOfText(own, unit, is12) : readPasted(pasted, unit, locale, timeZone);
      if (!read || Object.keys(read).length === 0) {
        setRefused(fill(strings.dateUnreadable, { text: pasted.trim().slice(0, 40) }));
        return false;
      }
      // A day without a time leaves the time there is.
      change({ ...values, ...read });
      return true;
    },
    forgetDraft: () => {
      // A whole date that the app refused. One that is not finished stays.
      if (stands !== null && stands !== value) forget();
    },
    reset: () => {
      forget();
      setRound((one) => one + 1);
      setRefused('');
      setLeft(false);
      resetValue();
    },
    isEmpty: state === 'empty',
    obstacle,
    message: state === 'incomplete' && !isLeft && !refused ? '' : obstacle,
    leave: () => setLeft(true),
  };
}

/** The offset stays for as long as the time is the second one of its hour. */
function keepOffset(
  { offset, ...values }: PartValues,
  unit: TextUnit,
  parts: readonly DatePart[],
  timeZone: string | undefined,
): PartValues {
  if (offset === undefined) return values;
  const { text } = textOfParts({ ...values, offset }, unit, parts);
  const moment = text === null ? null : momentOfText(text, timeZone);
  return moment !== null && toWallTime(moment, timeZone) === text ? { ...values, offset } : values;
}

const daysOnly: readonly DatePart[] = ['year', 'month', 'day'];

/** The minutes of a limit on this day: its time, when it has one and is on the same day. */
function minutesOn(limit: string | undefined, day: string): number | undefined {
  const [on, time] = limit?.includes('T') ? limit.split('T') : ['', limit];
  if (on !== day) return undefined;
  const [, hour, minute] = /^(\d{2}):(\d{2})/.exec(time ?? '') ?? [];
  return hour === undefined ? undefined : Number(hour) * 60 + Number(minute);
}

/** The time before or after this one in steps from the first one. After the last one the first one comes again. */
function nextTime(
  time: number,
  {
    step,
    direction,
    isLarge,
    isKnown,
    first,
    last,
  }: { step: number; direction: number; isLarge: boolean; isKnown: boolean; first: number; last: number },
): string {
  const count = Math.max(1, Math.floor((last - first) / step) + 1);
  const size = isLarge ? Math.max(1, Math.round(largeSteps.minute / step)) : 1;
  const place = (time - first) / step;
  let next = direction > 0 ? Math.floor(place) + (isKnown ? size : 0) : Math.ceil(place) - size;
  // From outside of the limits the first step is to the nearest one.
  if (place < 0 && direction > 0) next = 0;
  else if (place > count - 1 && direction < 0) next = count - 1;
  const minutes = first + (((next % count) + count) % count) * step;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** An empty part starts from the clock. */
function partsOfNow(now: string | undefined, is12: boolean): PartValues {
  const span = now ? spanOf(now) : null;
  return now && span
    ? { ...partsOfText(now, 'minute', is12), quarter: (unitOfDay(span.first, 'quarter') % 4) + 1 }
    : {};
}

interface Rules {
  unit: TextUnit;
  min: string | undefined;
  max: string | undefined;
  disabled: DisabledDates | undefined;
  date: string | undefined;
  timeZone: string | undefined;
  /** A server does not know the zone of the reader. */
  isClockKnown: boolean;
}

/** What is wrong with a time on that day in its zone: the clocks skip it, or never have that offset then. */
function clockProblem(text: string, { unit, date, timeZone, isClockKnown }: Rules, strings: UiStrings): string {
  if (!hasTime(unit) || !isClockKnown) return '';
  const full = unit === 'time' ? `${date?.slice(0, 10) ?? ''}T${text}` : text;
  const wall = readWall(full);
  if (wall === null) return '';
  const moments = momentsOf(wall, timeZone);
  if (moments.length === 0) return strings.timeSkipped;
  return hasOffset(full) && !moments.includes(momentOfText(full, timeZone) ?? Number.NaN) ? strings.timeWrong : '';
}

/** What is wrong with a date or time that the calendar has. */
function problemOf(
  text: string,
  rules: Rules,
  strings: UiStrings,
  nameOf: (limit: string) => string,
): string | undefined {
  const { unit, min, max, disabled, timeZone } = rules;
  const early = (limit: string): string => fill(strings.dateEarly, { date: nameOf(limit) });
  const late = (limit: string): string => fill(strings.dateLate, { date: nameOf(limit) });
  const dateUnit = dateUnitOf(unit);
  if (hasTime(unit)) {
    const problem = clockProblem(text, rules, strings);
    if (problem) return problem;
    if (min && isBefore(text, min, timeZone)) return early(min);
    // A limit without a time is the whole day.
    if (max && isBefore(dateUnit && !max.includes('T') ? `${max}T24` : max, text, timeZone)) return late(max);
  }
  if (!dateUnit) return undefined;
  const index = readUnit(text.slice(0, hasTime(unit) ? 10 : undefined), dateUnit)!;
  if (!hasTime(unit)) {
    if (min && offIn(dateUnit, { min })(index)) return early(min);
    if (max && offIn(dateUnit, { max })(index)) return late(max);
  }
  return offIn(dateUnit, { disabled })(index) ? strings.dateOff : undefined;
}

/** A value in words: "29 Mar 2026, 09:41". */
export function nameOfText(text: string, unit: TextUnit, locale: Intl.LocalesArgument, quarterName: string): string {
  const clock = unit === 'time' ? `1970-01-01T${text}` : text;
  const wall = clock.includes('T') ? readWall(clock) : null;
  if (wall !== null)
    return dateFormatter(locale, {
      ...(unit === 'time' ? {} : { dateStyle: 'medium' }),
      timeStyle: 'short',
      calendar: 'gregory',
      timeZone: 'UTC',
    }).format(wall);
  const span = spanOf(text);
  if (!span) return text;
  return nameOfUnit(unitOfDay(span.first, span.unit), span.unit, locale, quarterName, 'medium');
}

/** What people hear as the value of a part. */
export function valueTextOf(
  part: DatePart,
  value: number,
  locale: Intl.LocalesArgument,
  periods: DateLayout['periods'],
): string | undefined {
  if (part === 'month' && value >= 1 && value <= 12)
    return writeDay(Date.UTC(2026, value - 1, 1) / 86_400_000, locale, { month: 'long' });
  return part === 'period' ? periods?.[value] : undefined;
}
