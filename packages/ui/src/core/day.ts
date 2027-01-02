import { dateFormatter } from './locale';

/*
 * Days without a clock and without a zone. A day is a number that counts from 1970, so that one week later is 7 more. Months,
 * quarters and years are numbers of the same kind. Values of an app are text: `2026-03-29`, `2026-03`, `2026-Q1`, `2026`.
 */

export type DateUnit = 'day' | 'month' | 'quarter' | 'year';

/** Both days are in it. */
export interface DateRange {
  from: string;
  to: string;
}

const dayLength = 24 * 60 * 60 * 1000;
const pad = (value: number, length = 2): string => String(value).padStart(length, '0');

export interface DayParts {
  year: number;
  /** From 1. */
  month: number;
  day: number;
}

/** A month or a day too many goes on in the next one, as in a `Date`. */
export function dayOf(year: number, month: number, day: number): number {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getTime() / dayLength;
}

/** For `Intl`, with `timeZone: 'UTC'`. */
export const dateOfDay = (day: number): Date => new Date(day * dayLength);

export function partsOfDay(day: number): DayParts {
  const date = dateOfDay(day);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

export const daysInMonth = (year: number, month: number): number => dayOf(year, month + 1, 1) - dayOf(year, month, 1);

/** 0 is Sunday. */
export const weekdayOf = (day: number): number => (((day + 4) % 7) + 7) % 7;

/** The same day of another month, or the last day there when it has no such day. */
export function addMonths(day: number, months: number): number {
  const { year, month, day: date } = partsOfDay(day);
  const first = partsOfDay(dayOf(year, month + months, 1));
  return dayOf(first.year, first.month, Math.min(date, daysInMonth(first.year, first.month)));
}

/** In which month, quarter or year a day is. */
export function unitOfDay(day: number, unit: DateUnit): number {
  const { year, month } = partsOfDay(day);
  if (unit === 'day') return day;
  if (unit === 'month') return year * 12 + month - 1;
  if (unit === 'quarter') return year * 4 + Math.floor((month - 1) / 3);
  return year;
}

/** The first day of a month, quarter or year. */
export function firstDayOf(index: number, unit: DateUnit): number {
  if (unit === 'day') return index;
  if (unit === 'month') return dayOf(Math.floor(index / 12), (index % 12) + 1, 1);
  if (unit === 'quarter') return dayOf(Math.floor(index / 4), (index % 4) * 3 + 1, 1);
  return dayOf(index, 1, 1);
}

/** The years that the four digits of a value can say. */
export const firstDay: number = dayOf(1, 1, 1);
export const lastDay: number = dayOf(9999, 12, 31);

const unitText = /^(\d{4})(?:-Q([1-4])|-(\d{2})(?:-(\d{2}))?)?$/;

/** The days that a value is about: one for `2026-03-29`, all of March for `2026-03`. A time behind it does not count. */
export function spanOf(text: string): { unit: DateUnit; first: number; last: number } | null {
  const [whole, yearText, quarter, monthText, dayText] = unitText.exec(text.replace(/T.*$/, '')) ?? [];
  const year = Number(yearText);
  if (whole === undefined || year === 0) return null;
  const month = Number(monthText ?? 1);
  if (month < 1 || month > 12) return null;
  if (dayText !== undefined) {
    const day = Number(dayText);
    if (day < 1 || day > daysInMonth(year, month)) return null;
    return { unit: 'day', first: dayOf(year, month, day), last: dayOf(year, month, day) };
  }
  const unit: DateUnit = quarter === undefined ? (monthText === undefined ? 'year' : 'month') : 'quarter';
  const index = unit === 'year' ? year : unit === 'quarter' ? year * 4 + Number(quarter) - 1 : year * 12 + month - 1;
  return { unit, first: firstDayOf(index, unit), last: firstDayOf(index + 1, unit) - 1 };
}

/** The number of a value of this unit, or `null` when it is something else. */
export function readUnit(text: string | null | undefined, unit: DateUnit): number | null {
  const span = text ? spanOf(text) : null;
  return span?.unit === unit ? unitOfDay(span.first, unit) : null;
}

export function writeUnit(index: number, unit: DateUnit): string {
  const { year, month, day } = partsOfDay(firstDayOf(index, unit));
  if (unit === 'year') return pad(year, 4);
  if (unit === 'quarter') return `${pad(year, 4)}-Q${Math.floor((month - 1) / 3) + 1}`;
  return unit === 'month' ? `${pad(year, 4)}-${pad(month)}` : `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

/** The first and the last one that people may choose. A limit can be of another unit: `2026` ends in December. */
export function limitsOf(min: string | undefined, max: string | undefined, unit: DateUnit): [number, number] {
  const first = (min === undefined ? null : spanOf(min))?.first ?? firstDay;
  const last = (max === undefined ? null : spanOf(max))?.last ?? lastDay;
  return [unitOfDay(first, unit), unitOfDay(last, unit)];
}

/** What is off, as a list of values or a function of one. `2026-12` in the list is all of December. */
export type DisabledDates = ((value: string) => boolean) | readonly string[];

/** Makes one question of `min`, `max` and `disabled`. */
export function offIn(
  unit: DateUnit,
  { min, max, disabled }: { min?: string; max?: string; disabled?: DisabledDates },
): (index: number) => boolean {
  const [first, last] = limitsOf(min, max, unit);
  const spans = Array.isArray(disabled) ? (disabled as readonly string[]).flatMap((text) => spanOf(text) ?? []) : [];
  return (index) => {
    if (index < first || index > last) return true;
    if (typeof disabled === 'function') return disabled(writeUnit(index, unit));
    const [from, to] = [firstDayOf(index, unit), firstDayOf(index + 1, unit) - 1];
    return spans.some((span) => span.first <= from && span.last >= to);
  };
}

/** Regions where the week starts on Sunday or Saturday, for a browser that does not tell. From CLDR 47. */
const sunday =
  'AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN IS JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW';
const saturday = 'AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY AE';

interface WeekInfo {
  /** 0 is Sunday. */
  first: number;
  /** How many days of the year a week must have to be its first one. */
  minimalDays: number;
}

/** Not in the types of every version of TypeScript, and not in every browser. */
type LocaleWithWeek = Intl.Locale & {
  getWeekInfo?: () => { firstDay: number; minimalDays?: number };
  weekInfo?: { firstDay: number; minimalDays?: number };
};

export function weekInfoOf(locale: Intl.LocalesArgument, startsOn?: number): WeekInfo {
  const own = new Intl.Locale(dateFormatter(locale).resolvedOptions().locale) as LocaleWithWeek;
  const info = own.getWeekInfo?.() ?? own.weekInfo;
  const region = own.maximize().region ?? '-';
  const first = info ? info.firstDay % 7 : sunday.includes(region) ? 0 : saturday.includes(region) ? 6 : 1;
  const wanted = startsOn ?? first;
  // Not every browser tells which week is the first one. The rule of ISO 8601 belongs to a week that starts on Monday.
  return { first: wanted, minimalDays: (wanted === first ? info?.minimalDays : undefined) ?? (wanted === 1 ? 4 : 1) };
}

/** The number of the week that starts on `start`. */
export function weekNumberOf(start: number, { minimalDays }: WeekInfo): number {
  const decides = start + 7 - minimalDays;
  return Math.floor((decides - dayOf(partsOfDay(decides).year, 1, 1)) / 7) + 1;
}

/** Writes a day in the language of the page. */
export const writeDay = (day: number, locale: Intl.LocalesArgument, options: Intl.DateTimeFormatOptions): string =>
  dateFormatter(locale, { ...options, calendar: 'gregory', timeZone: 'UTC' }).format(dateOfDay(day));

/** The name of a value: "29 March 2026", "March 2026", "Q1 2026" or "2026". `quarter` is the text for that one. */
export function nameOfUnit(
  index: number,
  unit: DateUnit,
  locale: Intl.LocalesArgument,
  quarter: string,
  length: 'full' | 'long' | 'medium' = 'long',
): string {
  const first = firstDayOf(index, unit);
  if (unit === 'day') return writeDay(first, locale, { dateStyle: length });
  const year = writeDay(first, locale, { year: 'numeric' });
  if (unit === 'year') return year;
  if (unit === 'month')
    return writeDay(first, locale, { year: 'numeric', month: length === 'medium' ? 'short' : 'long' });
  return quarter.replace('{quarter}', String((index % 4) + 1)).replace('{year}', year);
}
