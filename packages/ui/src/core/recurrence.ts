import { addMonths, dayOf, daysInMonth, lastDay, partsOfDay, readUnit, weekdayOf, writeUnit } from './day';
import { isBefore, readWall, toInstant, toWallTime } from './zone';

/** A rule of iCalendar (RFC 5545) as an object. `FREQ=WEEKLY;INTERVAL=2;BYDAY=TU` is every second Tuesday. */
export interface RecurrenceRule {
  freq: 'daily' | 'monthly' | 'weekly' | 'yearly';
  /** 2 is every second week. */
  interval: number;
  /** Of a `weekly` rule. 0 is Sunday. Without any it is the day of the start. */
  weekdays: readonly number[];
  /** Of a `monthly` rule: 1 to 31, and -1 for the last day. */
  monthDay: number | null;
  /** Of a `monthly` rule: the second Tuesday is `{ place: 2, weekday: 2 }`, and -1 is the last one. */
  nth: { place: number; weekday: number } | null;
  /** The last day that it can be: `2026-05-29`. */
  until: string | null;
  /** How often in all. */
  count: number | null;
  /** The parts that this library does not know, as they are in the text. They stay in it. */
  others: readonly string[];
  /** `UNTIL` as it was in the text. It counts for as long as `until` is the same day. */
  untilText?: string;
  /** The same on the wall, when it has a time: `2026-05-29T23:59`. */
  untilTime?: string;
  /** `WKST`: on which day a week starts, for a rule with more than one week between. */
  weekStart?: number;
}

const weekdays = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const frequencies = new Map([
  ['DAILY', 'daily'],
  ['WEEKLY', 'weekly'],
  ['MONTHLY', 'monthly'],
  ['YEARLY', 'yearly'],
] as const);

function readUntil(text: string, timeZone: string | undefined): string | null {
  const [, year, month, day, clock, zone] = /^(\d{4})(\d{2})(\d{2})(?:T(\d{6})(Z?))?$/.exec(text) ?? [];
  const date = `${year}-${month}-${day}`;
  if (readUnit(date, 'day') === null) return null;
  if (!clock) return date;
  const time = `${date}T${clock.replace(/(..)(..)(..)/, '$1:$2:$3')}`;
  if (readWall(time) === null) return null;
  return zone ? toWallTime(`${time}Z`, timeZone) : time.slice(0, 16);
}

/** Two parts that mean something else together than each of them: the 31st *and* a Friday, or two ends. */
const pairs = [
  ['BYMONTHDAY', 'BYDAY'],
  ['COUNT', 'UNTIL'],
] as const;

/** `null` when it is no rule, or one that repeats in another way, such as each hour. */
export function readRule(text: string | null | undefined, timeZone?: string): RecurrenceRule | null {
  const parts = (text ?? '')
    .trim()
    .replace(/^RRULE:/i, '')
    .split(';')
    .filter(Boolean);
  const freq = frequencies.get(
    (parts
      .find((part) => /^FREQ=/i.test(part))
      ?.slice(5)
      .toUpperCase() ?? '') as 'DAILY',
  );
  if (!freq) return null;
  const rule: RecurrenceRule = {
    freq,
    interval: 1,
    weekdays: [],
    monthDay: null,
    nth: null,
    until: null,
    count: null,
    others: [],
  };
  const others: string[] = [];
  const seen = new Set<string>();
  const keys = new Set(parts.map((part) => part.slice(0, part.indexOf('=')).toUpperCase()));
  const unclear = new Set<string>(pairs.filter((pair) => pair.every((key) => keys.has(key))).flat());
  for (const part of parts) {
    const at = part.indexOf('=');
    const key = part.slice(0, at).toUpperCase();
    const isKnown =
      !seen.has(key) && !unclear.has(key) && readPart(rule, key, part.slice(at + 1).toUpperCase(), timeZone);
    seen.add(key);
    if (!isKnown) others.push(part);
  }
  return { ...rule, others };
}

/** Says whether the rule now has this part. */
function readPart(rule: RecurrenceRule, key: string, value: string, timeZone: string | undefined): boolean {
  const number = /^[+-]?\d{1,6}$/.test(value) ? Number(value) : 0;
  if (key === 'FREQ') return true;
  if (key === 'INTERVAL' && number > 0) rule.interval = number;
  else if (key === 'COUNT' && number > 0) rule.count = number;
  else if (key === 'WKST' && weekdays.includes(value)) rule.weekStart = weekdays.indexOf(value);
  else if (key === 'UNTIL') {
    const until = readUntil(value, timeZone);
    if (until === null) return false;
    rule.until = until.slice(0, 10);
    rule.untilText = value;
    if (until.includes('T')) rule.untilTime = until;
  } else if (key === 'BYMONTHDAY' && rule.freq === 'monthly' && number >= -1 && number <= 31 && number !== 0)
    rule.monthDay = number;
  else if (key === 'BYDAY' && rule.freq === 'weekly' && value.split(',').every((day) => weekdays.includes(day)))
    rule.weekdays = [...new Set(value.split(',').map((day) => weekdays.indexOf(day)))].toSorted((a, b) => a - b);
  else if (key === 'BYDAY' && rule.freq === 'monthly') {
    const [, place, day = ''] = /^\+?(-1|[1-5])([A-Z]{2})$/.exec(value) ?? [];
    if (!weekdays.includes(day)) return false;
    rule.nth = { place: Number(place), weekday: weekdays.indexOf(day) };
  } else return false;
  return true;
}

/** With a start that has a time, iCalendar wants the end as a moment: the end of that day in `timeZone`. */
export function writeRule(
  rule: RecurrenceRule,
  { hasTime = false, timeZone }: { hasTime?: boolean; timeZone?: string } = {},
): string {
  const { freq, interval, until, untilText, count, nth, monthDay, weekStart } = rule;
  let end: string | undefined;
  if (until !== null) {
    const compact = until.replaceAll('-', '');
    const moment = hasTime
      ? toInstant(`${until}T23:59:59`, timeZone)?.replace(/\.\d+/, '').replaceAll(/[-:]/g, '')
      : undefined;
    end =
      untilText !== undefined && readUntil(untilText, timeZone)?.slice(0, 10) === until
        ? untilText
        : (moment ?? compact);
  }
  const byDay =
    freq === 'weekly'
      ? rule.weekdays.map((day) => weekdays[day]).join(',')
      : freq === 'monthly' && nth
        ? `${nth.place}${weekdays[nth.weekday]}`
        : '';
  return [
    `FREQ=${freq.toUpperCase()}`,
    interval > 1 && `INTERVAL=${interval}`,
    byDay && `BYDAY=${byDay}`,
    freq === 'monthly' && monthDay !== null && `BYMONTHDAY=${monthDay}`,
    ...rule.others,
    weekStart !== undefined && `WKST=${weekdays[weekStart]}`,
    end && `UNTIL=${end}`,
    count !== null && until === null && `COUNT=${count}`,
  ]
    .filter(Boolean)
    .join(';');
}

/** The days of one period, `index` times the interval after the start. */
function daysOf(rule: RecurrenceRule, start: number, index: number): number[] {
  const step = index * rule.interval;
  const { year, month, day } = partsOfDay(start);
  if (rule.freq === 'daily') return [start + step];
  if (rule.freq === 'weekly') {
    const first = rule.weekStart ?? 1;
    const week = start - ((weekdayOf(start) - first + 7) % 7) + step * 7;
    const wanted = rule.weekdays.length > 0 ? rule.weekdays : [weekdayOf(start)];
    return wanted.map((weekday) => week + ((weekday - first + 7) % 7)).toSorted((a, b) => a - b);
  }
  const first = partsOfDay(addMonths(dayOf(year, month, 1), step * (rule.freq === 'yearly' ? 12 : 1)));
  const length = daysInMonth(first.year, first.month);
  let date = rule.freq === 'monthly' ? (rule.monthDay ?? day) : day;
  if (rule.freq === 'monthly' && rule.nth) {
    const { place, weekday } = rule.nth;
    const firstWeekday = weekdayOf(dayOf(first.year, first.month, 1));
    const firstOne = 1 + ((weekday - firstWeekday + 7) % 7);
    date = place > 0 ? firstOne + (place - 1) * 7 : firstOne + Math.floor((length - firstOne) / 7) * 7;
  }
  if (date === -1) date = length;
  // A month without a 31st is left out, as iCalendar says.
  return date > length ? [] : [dayOf(first.year, first.month, date)];
}

/** Enough for a rule of each day that started in 1970. */
const mostPeriods = 50_000;
/** Not more than it has. */
const daysIn: Readonly<Record<RecurrenceRule['freq'], number>> = { daily: 1, weekly: 7, monthly: 28, yearly: 365 };

/**
 * The next dates of a rule, from `from` on. `start` is its first day, and `COUNT` starts there. With times in both of them, a
 * date of today counts only when its time is still to come. `null` when the rule has parts that this library does not know: then
 * nobody should believe the dates.
 */
export function nextDates(
  rule: RecurrenceRule,
  start: string,
  amount = 3,
  from: string = start,
  timeZone?: string,
): string[] | null {
  const [first, wanted] = [readUnit(start.slice(0, 10), 'day'), readUnit(from.slice(0, 10), 'day')];
  if (rule.others.length > 0 || first === null || wanted === null) return null;
  const end = (rule.until === null ? null : readUnit(rule.until, 'day')) ?? lastDay;
  const dates: string[] = [];
  if (!(amount >= 1)) return dates;
  const clock = start.slice(10);
  const isPast = (date: string): boolean =>
    clock !== '' && from.includes('T') && isBefore(date + clock, from, timeZone);
  const { untilTime } = rule;
  const isOver = (date: string): boolean =>
    clock !== '' && untilTime?.slice(0, 10) === rule.until && isBefore(untilTime ?? '', date + clock, timeZone);
  let left = rule.count ?? Number.POSITIVE_INFINITY;
  for (let index = 0; index < mostPeriods; index += 1) {
    if (first + index * rule.interval * daysIn[rule.freq] > lastDay) return dates;
    for (const day of daysOf(rule, first, index)) {
      if (day < first) continue;
      const date = writeUnit(day, 'day');
      if (day > end || left === 0 || isOver(date)) return dates;
      left -= 1;
      if (day >= wanted && !isPast(date)) dates.push(date);
      if (dates.length >= amount) return dates;
    }
  }
  return dates;
}
