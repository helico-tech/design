import { dateFormatter } from './locale';

/*
 * The clock on the wall of a place, and the moment itself. This is the only file that knows both. A time on the wall counts
 * in milliseconds as if that place had UTC, and is written as `2026-03-29T09:41`.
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
  return Date.UTC(year, month - 1, date, hours, minutes, seconds) + (((time % second) + second) % second);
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

const wallText = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/;

/** `2026-03-29T09:41` as a number, or `null` when it is no such text or no such day. A day alone starts at midnight. */
export function readWall(text: string): number | null {
  const [, year, month, day, hour = '00', minute = '00', seconds = '00'] = wallText.exec(text) ?? [];
  if (year === undefined) return null;
  // `Date.UTC` would take the year 26 for 1926.
  const time = Date.parse(`${year}-${month}-${day}T${hour}:${minute}:${seconds}Z`);
  return Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== `${year}-${month}-${day}` ? null : time;
}

export const writeWall = (wall: number): string => new Date(wall).toISOString().slice(0, 16);

/**
 * The moment of a time on the wall of `timeZone`, for a server: `toInstant('2026-03-29T09:41', 'Europe/Amsterdam')` is
 * `2026-03-29T07:41:00.000Z`. Of an hour that comes twice it is the first one. A time that the clocks skip moves on by as
 * much as they do. `null` when the text is no time.
 */
export function toInstant(value: string, timeZone?: string): string | null {
  const wall = readWall(value);
  if (wall === null) return null;
  const before = wall - dayLength;
  const moment = momentsOf(wall, timeZone)[0] ?? wall - (wallClock(before, timeZone) - before);
  return new Date(moment).toISOString();
}

/** What the clock in `timeZone` says at a moment: `2026-03-29T09:41`. `null` when the moment is none. */
export function toWallTime(moment: Date | number | string, timeZone?: string): string | null {
  const time = Number(new Date(moment));
  return Number.isNaN(time) ? null : writeWall(wallClock(time, timeZone));
}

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
