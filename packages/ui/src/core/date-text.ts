import { type DateUnit, daysInMonth, spanOf, unitOfDay, writeDay, writeUnit } from './day';
import { dateFormatter, numberFormatter } from './locale';
import { toWallTime } from './zone';

/*
 * A date or a time as the parts that people type, in the order of their language. The part `hour` is what the clock shows:
 * from 1 to 12 beside a `period`, which is 0 before noon and 1 after it.
 */

export type DatePart = 'day' | 'hour' | 'minute' | 'month' | 'period' | 'quarter' | 'year';
/** `hour` and `minute` have the day before them, and `time` has not. */
export type TextUnit = DateUnit | 'hour' | 'minute' | 'time';
export type PartValues = Readonly<Partial<Record<DatePart, number>>> & {
  /** `+01:00`, only behind the second time of an hour that comes twice. */
  readonly offset?: string;
};

export type Piece =
  | { part: DatePart; /** Zeros in front of it, up to this length. */ length: number }
  | { part?: undefined; text: string };

export interface DateLayout {
  pieces: readonly Piece[];
  parts: readonly DatePart[];
  /** The words for before and after noon, when the language has a clock of 12 hours. */
  periods: readonly [string, string] | null;
  direction: 'ltr' | 'rtl';
}

const utc = { calendar: 'gregory', timeZone: 'UTC' } as const;
const day = { year: 'numeric', month: '2-digit', day: '2-digit' } as const;
const time = { hour: 'numeric', minute: '2-digit' } as const;
const formats: Readonly<Record<Exclude<TextUnit, 'quarter'>, Intl.DateTimeFormatOptions>> = {
  year: { year: 'numeric' },
  month: { year: 'numeric', month: '2-digit' },
  day,
  hour: { ...day, hour: 'numeric' },
  minute: { ...day, ...time },
  time,
};
const partOfType: Readonly<Partial<Record<Intl.DateTimeFormatPartTypes, DatePart>>> = {
  year: 'year',
  month: 'month',
  day: 'day',
  hour: 'hour',
  minute: 'minute',
  dayPeriod: 'period',
};
/** Of one digit each, so that it shows which of them get a zero. */
const sample = Date.UTC(2026, 2, 9, 9, 5);

export const hasTime = (unit: TextUnit): boolean => unit === 'hour' || unit === 'minute' || unit === 'time';
/** The value of the date alone, `null` for `time`. */
export const dateUnitOf = (unit: TextUnit): DateUnit | null =>
  unit === 'time' ? null : unit === 'hour' || unit === 'minute' ? 'day' : unit;

export const nameOfPeriod = (locale: Intl.LocalesArgument, period: number): string =>
  dateFormatter(locale, { hour: 'numeric', hour12: true, ...utc })
    .formatToParts(Date.UTC(2026, 2, 9, period * 12 + 9))
    .find(({ type }) => type === 'dayPeriod')?.value ?? (period === 0 ? 'AM' : 'PM');

export function layoutOf(unit: TextUnit, locale: Intl.LocalesArgument, quarterName: string): DateLayout {
  const pieces: Piece[] = [];
  const write = (text: string): void => {
    const last = pieces.at(-1);
    if (last && last.part === undefined) last.text += text;
    else if (text !== '') pieces.push({ text });
  };
  if (unit === 'quarter')
    for (const piece of quarterName.split(/(\{quarter\}|\{year\})/)) {
      if (piece === '{quarter}') pieces.push({ part: 'quarter', length: 1 });
      else if (piece === '{year}') pieces.push({ part: 'year', length: 4 });
      else write(piece);
    }
  else {
    const written = dateFormatter(locale, { ...formats[unit], ...utc }).formatToParts(sample);
    const is12 = written.some(({ type }) => type === 'dayPeriod');
    for (const { type, value } of written) {
      const part = partOfType[type];
      if (part) pieces.push({ part, length: part === 'year' ? 4 : part === 'hour' && !is12 ? 2 : value.length });
      else if (type === 'literal') write(value);
    }
  }
  const parts = pieces.flatMap(({ part }) => part ?? []);
  const { script } = new Intl.Locale(dateFormatter(locale).resolvedOptions().locale).maximize();
  return {
    pieces,
    parts,
    periods: parts.includes('period') ? [nameOfPeriod(locale, 0), nameOfPeriod(locale, 1)] : null,
    direction: /^(?:Arab|Hebr|Syrc|Thaa|Nkoo|Adlm|Rohg)$/.test(script ?? '') ? 'rtl' : 'ltr',
  };
}

/** The digits that people type in their language, as 0 to 9. */
export function latinDigits(text: string, locale: Intl.LocalesArgument): string {
  const own = Array.from(numberFormatter(locale, { useGrouping: false }).format(9_876_543_210)).toReversed();
  // Those of full width come from a Japanese or Chinese keyboard.
  return Array.from(text.normalize('NFKC'), (sign) => (own.includes(sign) ? String(own.indexOf(sign)) : sign)).join('');
}

export const lowestOf = (part: DatePart, is12: boolean): number =>
  part === 'minute' || part === 'period' || (part === 'hour' && !is12) ? 0 : 1;

export function highestOf(part: DatePart, is12: boolean, { year, month }: PartValues = {}): number {
  if (part === 'day') return month && month <= 12 ? daysInMonth(year || 2024, month) : 31;
  return { year: 9999, quarter: 4, month: 12, hour: is12 ? 12 : 23, minute: 59, period: 1 }[part];
}

const shapes: Readonly<Record<DateUnit, readonly [RegExp, readonly DatePart[]]>> = {
  year: [/^(\d{4})$/, ['year']],
  quarter: [/^(\d{4})-Q(\d)$/, ['year', 'quarter']],
  month: [/^(\d{4})-(\d{2})$/, ['year', 'month']],
  day: [/^(\d{4})-(\d{2})-(\d{2})$/, ['year', 'month', 'day']],
};

/**
 * The parts of a value, also of a day that cannot be, so that people see what is wrong. What the value does not say, such as
 * the time behind `2026-03-29`, stays open. A text that is no such value has no parts.
 */
export function partsOfText(text: string | null, unit: TextUnit, is12: boolean): PartValues {
  if (text === null) return {};
  const values: Partial<Record<DatePart, number>> = {};
  const dateUnit = dateUnitOf(unit);
  const at = text.indexOf('T');
  if (dateUnit) {
    const [shape, parts] = shapes[dateUnit];
    const found = shape.exec(at < 0 ? text : text.slice(0, at));
    if (!found) return {};
    parts.forEach((part, index) => {
      values[part] = Number(found[index + 1]);
    });
  }
  if (!hasTime(unit) || (dateUnit && at < 0)) return values;
  const clock = /^(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?([+-]\d{2}:\d{2})?/.exec(text.slice(at + 1));
  if (!clock) return values;
  const hour = Number(clock[1]);
  // An hour that cannot be stays as it is.
  values.hour = is12 && hour < 24 ? hour % 12 || 12 : hour;
  if (is12) values.period = hour < 12 ? 0 : 1;
  if (unit !== 'hour') values.minute = Number(clock[2]);
  return dateUnit && clock[3] ? { ...values, offset: clock[3] } : values;
}

const pad = (value: number | undefined, length = 2): string => String(value).padStart(length, '0');

type TextState = 'empty' | 'incomplete' | 'ok' | 'wrongDate' | 'wrongTime';
const none = (state: TextState): { state: TextState; text: null } => ({ state, text: null });

/**
 * The value of the parts. `wrong` is a date or a time that cannot be, and that is known as soon as the parts that say so are
 * there.
 */
export function textOfParts(
  values: PartValues,
  unit: TextUnit,
  parts: readonly DatePart[],
): { state: TextState; text: string | null } {
  const is12 = parts.includes('period');
  const filled = parts.filter((part) => values[part] !== undefined);
  if (filled.length === 0) return none('empty');
  for (const part of filled) {
    const value = values[part]!;
    // The year is not known for 29 February: then it can be.
    if (value < lowestOf(part, is12) || value > highestOf(part, is12, values))
      return none(part === 'hour' || part === 'minute' ? 'wrongTime' : 'wrongDate');
  }
  if (filled.length < parts.length) return none('incomplete');
  const { year, quarter, month, hour = 0, minute = 0, period } = values;
  const clock = `${pad(period === undefined ? hour : (hour % 12) + period * 12)}:${pad(minute)}`;
  const text = [
    pad(year, 4),
    ...(quarter === undefined ? [] : [`Q${quarter}`]),
    ...(month === undefined ? [] : [pad(month)]),
    ...(values.day === undefined ? [] : [pad(values.day)]),
  ].join('-');
  if (unit === 'time') return { state: 'ok', text: clock };
  return { state: 'ok', text: hasTime(unit) ? `${text}T${clock}${values.offset ?? ''}` : text };
}

/** From large to small, as in a value. */
const inTime: readonly DatePart[] = ['year', 'quarter', 'month', 'day'];

/** 26 is 2026 and 85 is 1985. */
export const fullYear = (year: number): number => (year >= 100 ? year : year < 50 ? 2000 + year : 1900 + year);

function readClock(text: string, periods: readonly string[], isAlone: boolean): PartValues | null {
  const found = (
    isAlone ? /(\d{1,2})(?:\s*[:.h]\s*(\d{2})(?:[:.]\d{2})?|(?=\s*\D*$))/ : /(\d{1,2}):(\d{2})(?::\d{2})?/
  ).exec(text);
  if (!found) return null;
  const rest = text.slice(found.index + found[0].length);
  const around = rest + text.slice(0, found.index);
  const period = [0, 1].find(
    (one) => around.includes(periods[one]!.toLowerCase()) || (one === 0 ? /\ba\.?m\b/ : /\bp\.?m\b/).test(around),
  );
  // "9" alone is no time, and "9 am" is.
  if (found[2] === undefined && period === undefined) return null;
  const hour = Number(found[1]);
  return { hour: period === undefined ? hour : (hour % 12) + period * 12, minute: Number(found[2] ?? 0) };
}

/**
 * Reads what people paste: a value of this library, a moment with a zone, or a date as their language writes it, also with
 * the name of the month. Returns the parts, also of a date that cannot be, or `null` when it is something else.
 */
export function readPasted(
  pasted: string,
  unit: TextUnit,
  locale: Intl.LocalesArgument,
  timeZone: string | undefined,
): PartValues | null {
  const is12 = layoutOf('time', locale, '').periods !== null;
  const trimmed = latinDigits(pasted, locale)
    .replaceAll(/[\u200e\u200f\u061c]/g, '')
    .trim();
  const isMoment = /^\d{4}-\d{2}-\d{2}T[\d:.]+(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  const iso = isMoment ? toWallTime(trimmed, timeZone) : trimmed;
  const dateUnit = dateUnitOf(unit);
  if (iso === null) return null;
  const own = iso.replace(/^(\d{4}-\d{2}-\d{2}) (?=\d{2}:\d{2})/, '$1T');
  const span = spanOf(own);
  if (unit === 'time' && own.includes('T')) return partsOfText(own.slice(own.indexOf('T') + 1), unit, is12);
  // A day is also good for a month, but not the other way around.
  if (dateUnit && span && (span.unit === dateUnit || span.unit === 'day')) {
    const date = writeUnit(unitOfDay(span.first, dateUnit), dateUnit);
    return partsOfText(hasTime(unit) ? date + own.slice(10) : date, unit, is12);
  }

  let text = own.toLowerCase();
  const values: Partial<Record<DatePart, number>> = {};
  if (hasTime(unit)) {
    const clock = readClock(text, [nameOfPeriod(locale, 0), nameOfPeriod(locale, 1)], unit === 'time');
    if (unit === 'time' && !clock) return null;
    if (clock) {
      const { hour = 0, minute = 0 } = clock;
      // An hour that cannot be stays as it is, so that people see it.
      values.hour = is12 && hour < 24 ? hour % 12 || 12 : hour;
      if (is12) values.period = hour < 12 ? 0 : 1;
      if (unit !== 'hour') values.minute = minute;
      text = text.replace(/\d{1,2}:\d{2}(?::\d{2})?/, ' ');
    }
  }
  if (!dateUnit) return values;
  const parts = layoutOf(dateUnit, locale, 'Q{quarter} {year}').parts;
  const month = dateUnit === 'day' || dateUnit === 'month' ? monthIn(text, locale) : undefined;
  const numbers = (text.match(/\d+/g) ?? []).map(Number);
  let order: readonly DatePart[] = month === undefined ? [...parts] : parts.filter((part) => part !== 'month');
  if (numbers.length !== order.length) return null;
  // A number of four digits is always the year.
  if (numbers[0]! > 999) order = inTime.filter((part) => order.includes(part));
  else if (numbers.at(-1)! > 999) order = [...order.filter((part) => part !== 'year'), 'year'];
  order.forEach((part, index) => {
    values[part] = numbers[index]!;
  });
  if (month !== undefined) values.month = month;
  values.year = fullYear(values.year ?? 0);
  return values;
}

/** The month that a text names, long or short. */
function monthIn(text: string, locale: Intl.LocalesArgument): number | undefined {
  const words: readonly string[] = text.match(/\p{L}[\p{L}\p{M}]*/gu) ?? [];
  const names = Array.from({ length: 12 }, (_, month) =>
    [locale, 'en-GB'].flatMap((language) =>
      (['long', 'short'] as const).map(
        (length) =>
          writeDay(Date.UTC(2026, month, 1) / 86_400_000, language, { month: length, day: 'numeric' })
            .toLowerCase()
            .match(/\p{L}[\p{L}\p{M}]{2,}/u)?.[0] ?? '',
      ),
    ),
  );
  const found = names.findIndex((forms) => forms.some((form) => form !== '' && words.includes(form)));
  return found === -1 ? undefined : found + 1;
}
