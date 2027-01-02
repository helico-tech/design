import { dateFormatter, numberFormatter } from './locale';
import { momentsOf, readWall, toInstant, wallClock, writeWall } from './zone';

/** A period up to now, which moves on with the clock, or one between two times on the wall. */
export type TimeRange =
  /** `PT3H` is the last 3 hours and `P7D` the last 7 days, as ISO 8601 writes them: minutes, hours, days or weeks. */
  | { last: string }
  /** `2026-03-29T09:41`. `to` is not in it. */
  | { from: string; to: string };

const minute = 60_000;
const day = 24 * 60 * minute;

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
  return length.days + length.minutes > 0 ? length : null;
}

const inTime = ({ days, minutes }: Length): number => days * day + minutes * minute;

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

/** A moment: a text with a zone, or what the clock on the wall of `timeZone` says. */
const momentOfText = (text: string, timeZone: string | undefined): number | null => {
  const moment = Date.parse(/(?:Z|[+-]\d{2}:\d{2})$/.test(text) ? text : (toInstant(text, timeZone) ?? ''));
  return Number.isNaN(moment) ? null : moment;
};

/** Both ends as moments in milliseconds. `null` when a part of it is no time. */
export function momentsOfRange(
  range: TimeRange,
  now: number,
  timeZone: string | undefined,
): { from: number; to: number } | null {
  if (!('last' in range)) {
    const [from, to] = [momentOfText(range.from, timeZone), momentOfText(range.to, timeZone)];
    return from === null || to === null ? null : { from, to };
  }
  const length = lengthOf(range.last);
  if (!length) return null;
  const start = now - length.minutes * minute;
  const wall = wallClock(start, timeZone) - length.days * day;
  const from =
    length.days === 0 ? start : (momentsOf(wall, timeZone)[0] ?? Date.parse(toInstant(writeWall(wall), timeZone)!));
  return { from, to: now };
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

/** Reads what `writeTimeRange` wrote. `null` when it is something else, as in an address that people changed. */
export function readTimeRange(text: string | null | undefined): TimeRange | null {
  if (!text) return null;
  if (lengthOf(text)) return { last: text };
  const [from = '', to = '', rest] = text.split('/');
  const [start, end] = [readWall(from), readWall(to)];
  return rest !== undefined ||
    start === null ||
    end === null ||
    start >= end ||
    !from.includes('T') ||
    !to.includes('T')
    ? null
    : { from, to };
}

/** The same length of time before or after a range. It never ends after now, and is `null` when it would stay where it is. */
export function shiftRange(
  range: TimeRange,
  step: -1 | 1,
  now: number,
  timeZone: string | undefined,
): { from: string; to: string } | null {
  const moments = momentsOfRange(range, now, timeZone);
  if (!moments) return null;
  const [from, to] = [wallClock(moments.from, timeZone), wallClock(moments.to, timeZone)];
  const write = (wall: number): string => writeWall(Math.floor(wall / minute) * minute);
  // Days go by the wall: midnight stays midnight. Hours go by the time itself, also in the night of the change.
  if (to - from >= day) {
    const length = to - from;
    const end = step < 0 ? from : Math.min(to + length, wallClock(now, timeZone));
    return step > 0 && end - to < minute ? null : { from: write(end - length), to: write(end) };
  }
  const length = moments.to - moments.from;
  const end = step < 0 ? moments.from : Math.min(moments.to + length, now);
  if (step > 0 && end - moments.to < minute) return null;
  return { from: write(wallClock(end - length, timeZone)), to: write(wallClock(end, timeZone)) };
}

/** The same length up to now. */
export function rangeUpToNow(range: TimeRange, now: number, timeZone: string | undefined): TimeRange {
  const moments = momentsOfRange(range, now, timeZone);
  return 'last' in range || !moments ? range : { last: writeLength(moments.to - moments.from) };
}

export function isLonger(range: TimeRange, limit: string, now: number, timeZone: string | undefined): boolean {
  const moments = momentsOfRange(range, now, timeZone);
  const length = lengthOf(limit);
  // A day of 25 hours is still a day.
  return (
    moments !== null && length !== null && moments.to - moments.from > inTime(length) + (length.days ? 60 * minute : 0)
  );
}

/** "29 Mar, 06:41 – 09:41", with the year when it is another one than now. */
export function nameOfRange(
  { from, to }: { from: string; to: string },
  locale: Intl.LocalesArgument,
  now: string | undefined,
): string {
  const [start, end] = [readWall(from), readWall(to)];
  if (start === null || end === null) return `${from} – ${to}`;
  const isThisYear = now !== undefined && [from, to].every((text) => text.slice(0, 4) === now.slice(0, 4));
  const formatter = dateFormatter(locale, {
    ...(isThisYear ? {} : { year: 'numeric' }),
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    calendar: 'gregory',
    timeZone: 'UTC',
  });
  return formatter.formatRange(start, end);
}
