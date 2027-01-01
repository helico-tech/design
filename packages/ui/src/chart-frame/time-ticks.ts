import { scaleUtc } from 'd3-scale';
import { dateFormatter } from '../core/locale';

const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;
export const day: number = 24 * hour;

const partNames = ['year', 'month', 'day', 'hour', 'minute', 'second'] as const;

/** What a clock on the wall says at `time`, as if that place had UTC. d3 only knows UTC and the zone of the computer. */
function wallClock(time: number, timeZone: string | undefined): number {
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
function momentOf(wall: number, near: number, timeZone: string | undefined): number {
  const guess = wall - (wallClock(near, timeZone) - near);
  // The clocks may have been changed between the two.
  return guess + (wall - wallClock(guess, timeZone));
}

export interface TimeTick {
  value: number;
  label: string;
}

/** Round times in the zone of the page: midnight is midnight there, also on the day that has 23 hours. */
export function timeTicks(
  from: number,
  to: number,
  count: number,
  locale: Intl.LocalesArgument,
  timeZone: string | undefined,
): TimeTick[] {
  if (!(to > from)) return [];
  const ticksOn = (start: number, end: number): { walls: number[]; step: number } => {
    const walls = scaleUtc().domain([start, end]).ticks(Math.max(1, count)).map(Number);
    return { walls, step: walls.length > 1 ? walls[1]! - walls[0]! : to - from };
  };
  const [start, end] = [wallClock(from, timeZone), wallClock(to, timeZone)];
  // How far the clocks are put forward in between, or back: then the clock on the wall says an hour twice, and that hour must
  // have its ticks. When they stay round after the change, they go on as the time itself does.
  const change = end - start - (to - from);
  const real = ticksOn(start, start + (to - from));
  const isReal = change !== 0 && real.step < day && change % real.step === 0;
  const { walls, step } = isReal ? real : ticksOn(start, end);
  const write = (value: number, options: Intl.DateTimeFormatOptions): string =>
    dateFormatter(locale, { timeZone, ...options }).format(value);
  const ticks: TimeTick[] = [];
  for (const wall of walls) {
    const value = isReal ? wall - start + from : momentOf(wall, from, timeZone);
    // An hour that is not there on that day.
    if (value < from || value > to || value <= (ticks.at(-1)?.value ?? Number.NEGATIVE_INFINITY)) continue;
    const date = new Date(isReal ? wallClock(value, timeZone) : wall);
    let options: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };
    if (step < minute) options = { ...options, second: '2-digit' };
    // The start of something larger says so.
    if (Number(date) % day === 0) options = { day: 'numeric', month: 'short' };
    if (step >= 28 * day) options = { month: 'short' };
    if (step >= 28 * day && date.getUTCMonth() === 0) options = { year: 'numeric' };
    ticks.push({ value, label: write(value, options) });
  }
  return ticks;
}

/** The whole time for a tooltip and a table. A value per day has no hour. */
export function timeName(
  value: number,
  step: number,
  locale: Intl.LocalesArgument,
  timeZone: string | undefined,
): string {
  const date: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' };
  if (step >= 28 * day) return dateFormatter(locale, { timeZone, month: 'long', year: 'numeric' }).format(value);
  // The days of a week in which the clocks are put forward have less than 24 hours on average.
  if (step >= day - hour) return dateFormatter(locale, { timeZone, ...date }).format(value);
  return dateFormatter(locale, {
    timeZone,
    ...date,
    hour: '2-digit',
    minute: '2-digit',
    ...(step < minute ? { second: '2-digit' } : {}),
  }).format(value);
}
