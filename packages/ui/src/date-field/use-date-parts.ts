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
import { useWallNow } from '../core/use-wall-now';
import { momentsOf, readWall } from '../core/zone';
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
  /** Minutes between two values of the arrow keys. */
  step?: number;
  /** The day of a `time`, to know the hour that the clocks skip. */
  date?: string;
  timeZone?: string;
  now?: string;
  parse?: (text: string) => string | null;
}

interface Draft {
  values: PartValues;
  /** The value that it makes. */
  stands: string | null;
  /** The value that it was made from. An app that does not take `null` keeps that one, and people still go on with theirs. */
  was: string | null;
}

export interface DateParts {
  layout: DateLayout;
  values: PartValues;
  value: string | null;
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
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [refused, setRefused] = React.useState('');
  const [isLeft, setLeft] = React.useState(false);

  const isDraftNow = draft !== null && (value === draft.stands || value === draft.was);
  const values = isDraftNow ? draft.values : partsOfText(value, unit, is12);
  // The app took it. From now on another value, also the one before, is news of the app.
  if (draft && draft.was !== draft.stands && value === draft.stands) setDraft({ ...draft, was: draft.stands });

  const change = (next: PartValues): void => {
    const { text } = textOfParts(next, unit, layout.parts);
    setRefused('');
    setDraft({ values: next, stands: text, was: value });
    setValue(text);
  };
  const setPart = (part: DatePart, next: number | undefined): void => {
    if (next !== values[part]) change({ ...values, [part]: next });
  };

  const { state, text } = textOfParts(values, unit, layout.parts);
  let obstacle = refused;
  if (!refused && state !== 'empty') {
    if (state === 'wrongDate') obstacle = strings.dateWrong;
    else if (state === 'wrongTime') obstacle = strings.timeWrong;
    else if (text === null) obstacle = strings.dateIncomplete;
    else {
      const rules = { unit, min, max, disabled, date, timeZone, isClockKnown: now !== undefined };
      const nameOf = (limit: string): string => nameOfText(limit, unit, locale, strings.quarterName);
      obstacle = problemOf(text, rules, strings, nameOf) ?? '';
    }
  }

  return {
    layout,
    values,
    value,
    choose: (next) => {
      setDraft(null);
      setRefused('');
      setValue(next);
    },
    setParts: (parts) => change({ ...values, ...parts }),
    setPart,
    spin: (part, direction, isLarge) => {
      const known = values[part];
      const lowest = lowestOf(part, is12);
      const highest = highestOf(part, is12, values);
      const size = part === 'minute' ? Math.max(step, isLarge ? largeSteps.minute : 1) : isLarge ? largeSteps[part] : 1;
      const start = known ?? partsOfNow(now, is12)[part] ?? lowest;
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
      if (draft && draft.stands !== null && draft.stands !== value) setDraft(null);
    },
    reset: () => {
      setDraft(null);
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

/** What is wrong with a date or time that the calendar has. */
function problemOf(
  text: string,
  { unit, min, max, disabled, date, timeZone, isClockKnown }: Rules,
  strings: UiStrings,
  nameOf: (limit: string) => string,
): string | undefined {
  const early = (limit: string): string => fill(strings.dateEarly, { date: nameOf(limit) });
  const late = (limit: string): string => fill(strings.dateLate, { date: nameOf(limit) });
  const dateUnit = dateUnitOf(unit);
  if (hasTime(unit)) {
    const wall = readWall(unit === 'time' ? `${date?.slice(0, 10) ?? ''}T${text}` : text);
    if (wall !== null && (isClockKnown || timeZone) && momentsOf(wall, timeZone).length === 0)
      return strings.timeSkipped;
    // As text they stand in the order of time. A limit without a time is the whole day.
    if (min && text < min) return early(min);
    if (max && text > (dateUnit && !max.includes('T') ? `${max}T24` : max)) return late(max);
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
