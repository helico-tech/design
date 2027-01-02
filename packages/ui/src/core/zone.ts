import { dateFormatter } from './locale';

/*
 * The clock on the wall of a place, and the moment itself. This is the only file that knows both. A time on the wall counts
 * in milliseconds as if that place had UTC, and is written as `2026-03-29T09:41`. In the night that the clocks go back an hour
 * comes twice. Only its second time has an offset behind it: `2026-10-25T02:30+01:00`.
 */

const second = 1000;
const dayLength = 24 * 60 * 60 * second;

const partNames = ['year', 'month', 'day', 'hour', 'minute', 'second'] as const;

/** What a clock on the wall says at `time`, as if that place had UTC. */
export function wallClock(time: number, timeZone: string | undefined): number {
  const parts = dateFormatter('en-US', {
    timeZone,
    calendar: 'gregory',
    numberingSystem: 'latn',
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(time);
  const values = partNames.map((name) => Number(parts.find(({ type }) => type === name)?.value));
  const [year = 0, month = 1, date = 1, hours = 0, minutes = 0, seconds = 0] = values;
  // `Date.UTC` would take the year 26 for 1926.
  const day = new Date(0).setUTCFullYear(year, month - 1, date);
  return day + ((hours * 60 + minutes) * 60 + seconds) * second + (((time % second) + second) % second);
}

/** The moment at which that clock says `wall`. */
export function momentOf(wall: number, near: number, timeZone: string | undefined): number {
  const guess = wall - (wallClock(near, timeZone) - near);
  // The clocks may have been changed between the two.
  return guess + (wall - wallClock(guess, timeZone));
}

/**
 * Each moment at which that clock says `wall`, the first one first. There are two when the clocks are put back, and none when
 * they are put forward over it.
 */
export function momentsOf(wall: number, timeZone: string | undefined): number[] {
  const moments = [wall - dayLength, wall + dayLength].map((near) => momentOf(wall, near, timeZone));
  return [...new Set(moments)].filter((moment) => wallClock(moment, timeZone) === wall).toSorted((a, b) => a - b);
}

const offsetText = /(?:Z|[+-]\d{2}:\d{2})$/;
/** Whether a text says which moment it is, in every zone. */
export const hasOffset = (text: string): boolean => text.includes('T') && offsetText.test(text);

const wallText = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:[+-]\d{2}:\d{2})?)?$/;

/**
 * `2026-03-29T09:41` as a number, or `null` when it is no such text or no such day. A day alone starts at midnight, and an
 * offset does not count.
 */
export function readWall(text: string): number | null {
  const [, year, month, day, hour = '00', minute = '00', seconds = '00'] = wallText.exec(text) ?? [];
  if (year === undefined || year === '0000') return null;
  const time = Date.parse(`${year}-${month}-${day}T${hour}:${minute}:${seconds}Z`);
  return Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== `${year}-${month}-${day}` ? null : time;
}

export const writeWall = (wall: number): string => new Date(wall).toISOString().slice(0, 16);

/** The moment of a text in milliseconds, or `null` when it is no time. Without an offset it is on the wall of `timeZone`. */
export function momentOfText(text: string, timeZone: string | undefined): number | null {
  const wall = readWall(text.replace(hasOffset(text) ? offsetText : '', ''));
  if (wall === null) return null;
  if (hasOffset(text)) {
    const moment = Date.parse(text);
    return Number.isNaN(moment) ? null : moment;
  }
  const before = wall - dayLength;
  return momentsOf(wall, timeZone)[0] ?? wall - (wallClock(before, timeZone) - before);
}

/** Whether one time on the wall comes before another one. As text they stand in order, but not in the hour that comes twice. */
export function isBefore(one: string, other: string, timeZone: string | undefined): boolean {
  if (hasOffset(one) || hasOffset(other)) {
    const [here, there] = [momentOfText(one, timeZone), momentOfText(other, timeZone)];
    if (here !== null && there !== null) return here < there;
  }
  return one < other;
}

/**
 * The moment of a time on the wall of `timeZone`, for a server: `toInstant('2026-03-29T09:41', 'Europe/Amsterdam')` is
 * `2026-03-29T07:41:00.000Z`. Of an hour that comes twice it is the first one, and the second one has its offset in the text. A
 * time that the clocks skip moves on by as much as they do. `null` when the text is no time.
 */
export function toInstant(value: string, timeZone?: string): string | null {
  const moment = momentOfText(value, timeZone);
  return moment === null ? null : new Date(moment).toISOString();
}

/**
 * What the clock in `timeZone` says at a moment: `2026-03-29T09:41`. Of an hour that comes twice the second one has its offset:
 * `2026-10-25T02:30+01:00`. `null` when the moment is none.
 */
export function toWallTime(moment: Date | number | string, timeZone?: string): string | null {
  const time = Number(new Date(moment));
  if (Number.isNaN(time)) return null;
  const wall = wallClock(time, timeZone);
  const text = writeWall(wall);
  return momentsOf(wall, timeZone)[1] === time ? text + writeOffset(wall - time) : text;
}

const pad = (value: number): string => String(value).padStart(2, '0');

function writeOffset(offset: number): string {
  const minutes = Math.round(Math.abs(offset) / 60_000);
  return `${offset < 0 ? '-' : '+'}${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** The short word for the zone at a moment: "CET" or "GMT+1". */
export const shortZone = (timeZone: string | undefined, moment: number, locale: Intl.LocalesArgument): string =>
  dateFormatter(locale, { timeZone, timeZoneName: 'short' })
    .formatToParts(moment)
    .find(({ type }) => type === 'timeZoneName')?.value ?? '';

/**
 * The name of a zone for people: "Central European Summer Time (Amsterdam)". The name alone does not say which of its cities,
 * and the city alone not which hour.
 */
export function nameOfZone(timeZone: string | undefined, moment: number, locale: Intl.LocalesArgument): string {
  const formatter = dateFormatter(locale, { timeZone, timeZoneName: 'long' });
  const name = formatter.formatToParts(moment).find(({ type }) => type === 'timeZoneName')?.value ?? '';
  const zone = formatter.resolvedOptions().timeZone;
  const city = zone.includes('/') ? zone.slice(zone.lastIndexOf('/') + 1).replaceAll('_', ' ') : '';
  return city && !zone.startsWith('Etc/') ? `${name} (${city})` : name || zone;
}
