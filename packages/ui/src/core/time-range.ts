import { spanOf, writeUnit } from './day';
import { dateFormatter, numberFormatter } from './locale';
import { hasOffset, momentOfText, readWall, toWallTime, wallClock, writeWall } from './zone';

/** A period up to now, which moves on with the clock, or one between two times on the wall. */
export type TimeRange =
  /** `PT3H` is the last 3 hours and `P7D` the last 7 days, as ISO 8601 writes them: minutes, hours, days or weeks. */
  | { last: string }
  /** `2026-03-29T09:41`. `to` is not in it. The second time that an hour comes has its offset: `2026-10-25T02:30+01:00`. */
  | { from: string; to: string };

const minute = 60_000;
const day = 24 * 60 * minute;
/** 100 years. What is longer comes from an address that people changed, and has no start that a date can say. */
const mostDays = 36_525;

interface Length {
  /** On the wall: from 9:41 to 9:41, also when the clocks were changed in between. */
  days: number;
  minutes: number;
}

export function lengthOf(text: string): Length | null {
  const found = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(text);
  if (!found) return null;
  const [weeks = 0, days = 0, hours = 0, minutes = 0] = found.slice(1).map((part) => Number(part ?? 0));
  const length = { days: weeks * 7 + days, minutes: hours * 60 + minutes };
  const inDays = length.days + length.minutes / 1440;
  return inDays > 0 && inDays <= mostDays ? length : null;
}

/** `PT3H` for three hours. Whole days are days. */
function writeLength(time: number): string {
  const minutes = Math.max(1, Math.round(time / minute));
  const [days, hours, rest] = [Math.floor(minutes / 1440), Math.floor((minutes % 1440) / 60), minutes % 60];
  const clock = `${hours ? `${hours}H` : ''}${rest ? `${rest}M` : ''}`;
  return `P${days ? `${days}D` : ''}${clock ? `T${clock}` : ''}`;
}

/** "3 hours", or "1 day 6 hours". */
export function nameOfLength(text: string, locale: Intl.LocalesArgument): string {
  const length = lengthOf(text);
  if (!length) return text;
  const units = [
    ['day', length.days],
    ['hour', Math.floor(length.minutes / 60)],
    ['minute', length.minutes % 60],
  ] as const;
  return units
    .filter(([, value]) => value > 0)
    .map(([unit, value]) => numberFormatter(locale, { style: 'unit', unit, unitDisplay: 'long' }).format(value))
    .join(' ');
}

/** Both ends as moments in milliseconds. `null` when a part of it is no time, or when it ends before it starts. */
export function momentsOfRange(
  range: TimeRange,
  now: number,
  timeZone: string | undefined,
): { from: number; to: number } | null {
  if (!('last' in range)) {
    const [from, to] = [momentOfText(range.from, timeZone), momentOfText(range.to, timeZone)];
    return from === null || to === null || from >= to ? null : { from, to };
  }
  const length = lengthOf(range.last);
  if (!length) return null;
  const start = now - length.minutes * minute;
  const wall = wallClock(start, timeZone) - length.days * day;
  const from = length.days === 0 ? start : momentOfText(writeWall(wall), timeZone);
  return from === null ? null : { from, to: now };
}

/**
 * The two moments of a range, for a question to a server: `{ from: '2026-03-29T04:41:00.000Z', to: ... }`. `now` is a time on
 * the wall of `timeZone` or a moment, and without it the clock of the computer. `null` when the range is none.
 */
export function resolveTimeRange(
  range: TimeRange,
  { now, timeZone }: { now?: string; timeZone?: string } = {},
): { from: string; to: string } | null {
  const moment = now === undefined ? Date.now() : momentOfText(now, timeZone);
  const found = moment === null ? null : momentsOfRange(range, moment, timeZone);
  return found && { from: new Date(found.from).toISOString(), to: new Date(found.to).toISOString() };
}

/** For an address: `PT3H` stays "the last 3 hours" for whoever opens the link, and a fixed range is `from/to`. */
export const writeTimeRange = (range: TimeRange): string =>
  'last' in range ? range.last : `${range.from}/${range.to}`;

/** In the hour that comes twice the clock can say less at the end than at the start. Its zone knows, and it is not here. */
const fold = 3 * 60 * minute;

/** Reads what `writeTimeRange` wrote. `null` when it is something else, as in an address that people changed. */
export function readTimeRange(text: string | null | undefined): TimeRange | null {
  if (!text) return null;
  if (lengthOf(text)) return { last: text };
  const [from = '', to = '', rest] = text.split('/');
  const [start, end] = [readWall(from), readWall(to)];
  return rest !== undefined ||
    start === null ||
    end === null ||
    start >= end + (hasOffset(to) && !hasOffset(from) ? fold : 0) ||
    !from.includes('T') ||
    !to.includes('T')
    ? null
    : { from, to };
}

/**
 * The same length of time before or after a range. It never ends after now and never starts before `min`, and is `null` when
 * it would stay where it is.
 */
export function shiftRange(
  range: TimeRange,
  step: -1 | 1,
  now: number,
  timeZone: string | undefined,
  min?: string,
): { from: string; to: string } | null {
  const moments = momentsOfRange(range, now, timeZone);
  if (!moments) return null;
  const firstDay = min === undefined ? null : spanOf(min);
  const first = min?.includes('T') ? momentOfText(min, timeZone) : null;
  const start =
    first ?? (firstDay && momentOfText(writeUnit(firstDay.first, 'day'), timeZone)) ?? Number.NEGATIVE_INFINITY;
  const wall = (moment: number): number => (Number.isFinite(moment) ? wallClock(moment, timeZone) : moment);
  // Days go by the wall: midnight stays midnight. Hours go by the time itself, also in the night of the change.
  const isDays = wall(moments.to) - wall(moments.from) >= day;
  const line = isDays ? wall : (moment: number): number => moment;
  const back = (place: number): number | null => (isDays ? momentOfText(writeWall(place), timeZone) : place);
  const [from, to] = [line(moments.from), line(moments.to)];
  const length = to - from;
  let next: [number | null, number | null];
  if (step < 0) {
    const place = Math.max(from - length, line(start));
    if (from - place < minute) return null;
    next = [back(place), place === from - length ? moments.from : back(place + length)];
  } else {
    const place = Math.min(to + length, line(now));
    if (place - to < minute) return null;
    next = [place === to + length ? moments.to : back(place - length), place === to + length ? back(place) : now];
  }
  const [one, other] = next.map((moment) => moment !== null && toWallTime(moment, timeZone));
  return one && other && readWall(one) !== null ? { from: one, to: other } : null;
}

/** The same length up to now. From noon to noon is a day, also when the clocks were changed in between. */
export function rangeUpToNow(range: TimeRange, now: number, timeZone: string | undefined): TimeRange {
  const moments = momentsOfRange(range, now, timeZone);
  if ('last' in range || !moments) return range;
  const onWall = wallClock(moments.to, timeZone) - wallClock(moments.from, timeZone);
  return { last: writeLength(onWall >= day ? onWall : moments.to - moments.from) };
}

/** Days of the limit are days of the calendar, of 23 or 25 hours when the clocks are changed. */
export function isLonger(range: TimeRange, limit: string, now: number, timeZone: string | undefined): boolean {
  const moments = momentsOfRange(range, now, timeZone);
  const length = lengthOf(limit);
  if (!moments || !length) return false;
  const end =
    length.days === 0
      ? moments.from
      : momentOfText(writeWall(wallClock(moments.from, timeZone) + length.days * day), timeZone);
  return end !== null && moments.to > end + length.minutes * minute;
}

/** "29 Mar, 06:41 – 09:41", with the year when it is another one than now. */
export function nameOfRange(
  { from, to }: { from: string; to: string },
  locale: Intl.LocalesArgument,
  now: string | undefined,
  timeZone?: string,
): string {
  const [start, end] = [readWall(from), readWall(to)];
  if (start === null || end === null) return `${from} – ${to}`;
  const isThisYear = now !== undefined && [from, to].every((text) => text.slice(0, 4) === now.slice(0, 4));
  const options: Intl.DateTimeFormatOptions = {
    ...(isThisYear ? {} : { year: 'numeric' }),
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    calendar: 'gregory',
  };
  // Both ends can say 2:30, and only the word for the zone tells them apart.
  if (hasOffset(from) || hasOffset(to)) {
    const formatter = dateFormatter(locale, { ...options, timeZone, timeZoneName: 'short' });
    return [from, to].map((text) => formatter.format(momentOfText(text, timeZone) ?? 0)).join(' – ');
  }
  return dateFormatter(locale, { ...options, timeZone: 'UTC' }).formatRange(start, end);
}
