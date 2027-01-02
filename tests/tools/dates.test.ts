import { describe, expect, test } from 'vitest';
import {
  addMonths,
  limitsOf,
  offIn,
  readUnit,
  spanOf,
  unitOfDay,
  weekdayOf,
  weekInfoOf,
  weekNumberOf,
  writeUnit,
} from '../../packages/ui/src/core/day.ts';
import { layoutOf, partsOfText, readPasted, type TextUnit, textOfParts } from '../../packages/ui/src/core/date-text.ts';
import { nextDates, readRule, writeRule } from '../../packages/ui/src/core/recurrence.ts';
import {
  isLonger,
  nameOfLength,
  rangeUpToNow,
  readTimeRange,
  resolveTimeRange,
  shiftRange,
  writeTimeRange,
} from '../../packages/ui/src/core/time-range.ts';
import { momentsOf, nameOfZone, readWall, toInstant, toWallTime } from '../../packages/ui/src/core/zone.ts';

const day = (text: string): number => readUnit(text, 'day')!;

describe('days', () => {
  test('go to text and back in each unit, also in the years before 100', () => {
    for (const text of ['2026-03-29', '2024-02-29', '0026-01-31', '9999-12-31', '1969-12-31'])
      expect(writeUnit(day(text), 'day')).toBe(text);
    expect(writeUnit(readUnit('2026-Q1', 'quarter')!, 'quarter')).toBe('2026-Q1');
    expect(writeUnit(readUnit('2026-12', 'month')! + 1, 'month')).toBe('2027-01');
    expect(writeUnit(unitOfDay(day('2026-08-09'), 'quarter'), 'quarter')).toBe('2026-Q3');
  });

  test.each(['2026-02-31', '2026-13', '2026-00-10', '2026-Q5', '0000', '26-01-01', '', 'constructor'])(
    '%j is none',
    (text) => expect(spanOf(text)).toBeNull(),
  );

  test('know their weekday and week, also where the year starts in the last week of the one before', () => {
    expect(weekdayOf(day('2026-03-29'))).toBe(0);
    expect(weekdayOf(day('1969-12-31'))).toBe(3);
    const iso = weekInfoOf('nl-NL');
    expect(iso).toEqual({ first: 1, minimalDays: 4 });
    expect(weekNumberOf(day('2025-12-29'), iso)).toBe(1);
    expect(weekNumberOf(day('2026-12-28'), iso)).toBe(53);
    const american = weekInfoOf('en-US');
    expect(american.first).toBe(0);
    expect(weekNumberOf(day('2025-12-28'), american)).toBe(1);
    expect(weekInfoOf('en-US', 1).first).toBe(1);
  });

  test('a month later is the last day where there is no such day', () => {
    expect(writeUnit(addMonths(day('2026-01-31'), 1), 'day')).toBe('2026-02-28');
    expect(writeUnit(addMonths(day('2024-02-29'), -12), 'day')).toBe('2023-02-28');
  });

  test('limits and lists can be of another unit', () => {
    const [first, last] = limitsOf('2026-02-10', '2026', 'month');
    expect([writeUnit(first, 'month'), writeUnit(last, 'month')]).toEqual(['2026-02', '2026-12']);
    const isOff = offIn('day', { min: '2026-03', disabled: ['2026-04', '2026-05-05'] });
    expect(
      ['2026-02-28', '2026-03-01', '2026-04-15', '2026-05-04', '2026-05-05'].map((one) => isOff(day(one))),
    ).toEqual([true, false, true, false, true]);
  });
});

describe('the clock on the wall', () => {
  const zone = 'Europe/Amsterdam';

  test('gives a moment, and the moment gives it back', () => {
    expect(toInstant('2026-03-28T09:41', zone)).toBe('2026-03-28T08:41:00.000Z');
    expect(toInstant('2026-03-29T09:41', zone)).toBe('2026-03-29T07:41:00.000Z');
    expect(toWallTime('2026-03-29T07:41:00Z', zone)).toBe('2026-03-29T09:41');
    expect(toInstant('2026-02-31T09:41', zone)).toBeNull();
    expect(toInstant('2026-02-01T25:00', zone)).toBeNull();
    expect(toWallTime('soon', zone)).toBeNull();
  });

  test('an hour that never comes has no moment, and an hour that comes twice has two', () => {
    expect(momentsOf(readWall('2026-03-29T02:30')!, zone)).toEqual([]);
    expect(toInstant('2026-03-29T02:30', zone)).toBe('2026-03-29T01:30:00.000Z');
    expect(momentsOf(readWall('2026-10-25T02:30')!, zone).map((one) => new Date(one).toISOString())).toEqual([
      '2026-10-25T00:30:00.000Z',
      '2026-10-25T01:30:00.000Z',
    ]);
    expect(momentsOf(readWall('2026-10-25T02:30')!, 'America/New_York')).toHaveLength(1);
    // A zone where the clocks go half an hour, and one that lost a whole day.
    expect(momentsOf(readWall('2026-04-05T01:45')!, 'Australia/Lord_Howe')).toHaveLength(2);
    expect(momentsOf(readWall('2011-12-30T12:00')!, 'Pacific/Apia')).toEqual([]);
  });
});

describe('a date as text', () => {
  const zone = 'Europe/Amsterdam';
  const order = (unit: TextUnit, locale: string): string =>
    layoutOf(unit, locale, 'Q{quarter} {year}')
      .pieces.map((piece) => (piece.part === undefined ? piece.text.replaceAll(/[\s\u200f]/g, ' ') : piece.part))
      .join('');
  const read = (text: string, unit: TextUnit, locale: string): string | null => {
    const values = readPasted(text, unit, locale, zone);
    return values && textOfParts(values, unit, layoutOf(unit, locale, 'Q{quarter} {year}').parts).text;
  };

  test('has the order and the clock of its language', () => {
    expect(order('day', 'en-GB')).toBe('day/month/year');
    expect(order('day', 'en-US')).toBe('month/day/year');
    expect(order('day', 'hu')).toBe('year. month. day.');
    expect(order('time', 'nl')).toBe('hour:minute');
    expect(order('time', 'en-US')).toBe('hour:minute period');
    expect(order('quarter', 'nl')).toBe('Qquarter year');
    expect(layoutOf('day', 'th-TH', '').parts).toEqual(['day', 'month', 'year']);
    expect(layoutOf('day', 'ar-EG', '').direction).toBe('rtl');
  });

  test.each([
    ['2026-03-29', 'day', 'en-US', '2026-03-29'],
    ['3/29/2026', 'day', 'en-US', '2026-03-29'],
    ['29-3-2026', 'day', 'nl', '2026-03-29'],
    ['29.03.26', 'day', 'de', '2026-03-29'],
    ['29 maart 2026', 'day', 'nl', '2026-03-29'],
    ['March 29, 2026', 'day', 'nl', '2026-03-29'],
    ['٢٩/٣/٢٠٢٦', 'day', 'ar-EG', '2026-03-29'],
    ['2026-03-28T23:30:00Z', 'minute', 'en-GB', '2026-03-29T00:30'],
    ['29/03/2026, 9:41 pm', 'minute', 'en-GB', '2026-03-29T21:41'],
    ['9.41', 'time', 'en-GB', '09:41'],
    ['9 pm', 'time', 'en-US', '21:00'],
    ['12:05 AM', 'time', 'en-US', '00:05'],
    ['2026-03-29', 'month', 'nl', '2026-03'],
    ['Q3 2026', 'quarter', 'nl', '2026-Q3'],
    ['31/02/2026', 'day', 'en-GB', null],
    ['call me', 'day', 'en-GB', null],
    ['constructor', 'month', 'en-GB', null],
  ] as const)('reads %j as a %s in %s', (text, unit, locale, value) => expect(read(text, unit, locale)).toBe(value));

  test('what cannot be stays in its parts', () => {
    expect(readPasted('31/02/2026', 'day', 'en-GB', zone)).toEqual({ year: 2026, month: 2, day: 31 });
    expect(textOfParts({ day: 29, month: 2 }, 'day', ['day', 'month', 'year']).state).toBe('incomplete');
    expect(textOfParts({ day: 29, month: 2, year: 2025 }, 'day', ['day', 'month', 'year']).state).toBe('wrongDate');
    expect(textOfParts({ month: 13 }, 'day', ['day', 'month', 'year']).state).toBe('wrongDate');
    expect(partsOfText('2026-03-29T12:05', 'minute', true)).toEqual({
      year: 2026,
      month: 3,
      day: 29,
      hour: 12,
      minute: 5,
      period: 1,
    });
  });
});

describe('a period', () => {
  const timeZone = 'Europe/Amsterdam';
  const at = (text: string): number => Date.parse(toInstant(text, timeZone)!);

  test('goes to an address and back, and a wrong address is none', () => {
    for (const text of ['PT3H', 'P7D', 'P1DT6H', '2026-03-28T09:41/2026-03-29T09:41'])
      expect(writeTimeRange(readTimeRange(text)!)).toBe(text);
    for (const text of [
      '',
      'P',
      'PT',
      'PT0M',
      '3h',
      '2026-03-29T09:41',
      '2026-03-29T09:41/2026-03-28T09:41',
      '2026-03-29/2026-03-30',
    ])
      expect(readTimeRange(text)).toBeNull();
  });

  test('hours go by the time itself and days by the wall, in the night that the clocks change', () => {
    expect(resolveTimeRange({ last: 'PT3H' }, { now: '2026-03-29T04:00', timeZone })).toEqual({
      from: '2026-03-28T23:00:00.000Z',
      to: '2026-03-29T02:00:00.000Z',
    });
    expect(resolveTimeRange({ last: 'P1D' }, { now: '2026-03-29T09:41', timeZone })?.from).toBe(
      toInstant('2026-03-28T09:41', timeZone),
    );
    expect(resolveTimeRange({ from: 'x', to: 'y' }, { timeZone })).toBeNull();
  });

  test('goes back and forward by its own length, and not after now', () => {
    const now = at('2026-03-29T09:41');
    const before = shiftRange({ last: 'PT3H' }, -1, now, timeZone)!;
    expect(before).toEqual({ from: '2026-03-29T03:41', to: '2026-03-29T06:41' });
    expect(shiftRange(before, 1, now, timeZone)).toEqual({ from: '2026-03-29T06:41', to: '2026-03-29T09:41' });
    expect(shiftRange({ from: '2026-03-29T05:41', to: '2026-03-29T08:41' }, 1, now, timeZone)?.to).toBe(
      '2026-03-29T09:41',
    );
    expect(shiftRange({ last: 'PT3H' }, 1, now, timeZone)).toBeNull();
    expect(
      shiftRange({ from: '2026-03-30T00:00', to: '2026-03-31T00:00' }, -1, at('2026-04-09T00:00'), timeZone),
    ).toEqual({
      from: '2026-03-29T00:00',
      to: '2026-03-30T00:00',
    });
    expect(rangeUpToNow(before, now, timeZone)).toEqual({ last: 'PT3H' });
  });

  test('has a name, and a limit', () => {
    expect(nameOfLength('P1DT6H', 'en')).toBe('1 day 6 hours');
    expect(nameOfLength('PT90M', 'nl')).toBe('1 uur 30 minuten');
    expect(nameOfZone(timeZone, at('2026-03-29T09:41'), 'en-GB')).toBe('Central European Summer Time (Amsterdam)');
    const week = { from: '2026-03-25T00:00', to: '2026-04-01T00:00' };
    expect(isLonger(week, 'P7D', 0, timeZone)).toBe(false);
    expect(isLonger(week, 'P6D', 0, timeZone)).toBe(true);
  });
});

describe('a rule of iCalendar', () => {
  const next = (rule: string, start: string, amount?: number, from?: string): string[] | null =>
    nextDates(readRule(rule)!, start, amount, from);

  test.each([
    'FREQ=DAILY',
    'FREQ=WEEKLY;INTERVAL=2;BYDAY=TU',
    'FREQ=MONTHLY;BYDAY=-1FR;UNTIL=20260529',
    'FREQ=MONTHLY;BYMONTHDAY=-1;COUNT=4',
    'FREQ=YEARLY;BYMONTH=3;X-TIDE=HIGH;COUNT=10',
    'FREQ=WEEKLY;BYDAY=MO,WE;WKST=SU;UNTIL=20260529T080000Z',
  ])('%s goes to an object and back', (text) => expect(writeRule(readRule(text)!)).toBe(text));

  test('keeps what it does not know, and leaves the dates out then', () => {
    expect(readRule('RRULE:freq=monthly;byday=MO,TU;BYSETPOS=1;INTERVAL=x')?.others).toEqual([
      'byday=MO,TU',
      'BYSETPOS=1',
      'INTERVAL=x',
    ]);
    expect(next('FREQ=MONTHLY;BYSETPOS=1', '2026-01-01')).toBeNull();
    for (const text of ['', 'FREQ=HOURLY', 'constructor', 'FREQ=constructor']) expect(readRule(text)).toBeNull();
  });

  test('ends at the end of a day in its zone', () => {
    const rule = { ...readRule('FREQ=DAILY')!, until: '2026-05-29' };
    const zone = { hasTime: true, timeZone: 'America/New_York' };
    expect(writeRule(rule, zone)).toBe('FREQ=DAILY;UNTIL=20260530T035959Z');
    expect(readRule('FREQ=DAILY;UNTIL=20260530T035959Z', 'America/New_York')?.until).toBe('2026-05-29');
    expect(writeRule(rule)).toBe('FREQ=DAILY;UNTIL=20260529');
  });

  test('knows its next dates', () => {
    expect(next('FREQ=WEEKLY;INTERVAL=2;BYDAY=TU', '2026-03-31')).toEqual(['2026-03-31', '2026-04-14', '2026-04-28']);
    expect(next('FREQ=WEEKLY;BYDAY=SU,MO', '2026-04-01')).toEqual(['2026-04-05', '2026-04-06', '2026-04-12']);
    // The example of RFC 5545 about the start of the week.
    expect(next('FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=MO', '1997-08-05', 9)).toEqual([
      '1997-08-05',
      '1997-08-10',
      '1997-08-19',
      '1997-08-24',
    ]);
    expect(next('FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=SU', '1997-08-05', 9)).toEqual([
      '1997-08-05',
      '1997-08-17',
      '1997-08-19',
      '1997-08-31',
    ]);
    expect(next('FREQ=MONTHLY', '2026-01-31')).toEqual(['2026-01-31', '2026-03-31', '2026-05-31']);
    expect(next('FREQ=MONTHLY;BYMONTHDAY=-1', '2026-01-31')).toEqual(['2026-01-31', '2026-02-28', '2026-03-31']);
    expect(next('FREQ=MONTHLY;BYDAY=2TU', '2026-03-31')).toEqual(['2026-04-14', '2026-05-12', '2026-06-09']);
    expect(next('FREQ=MONTHLY;BYDAY=-1FR', '2026-03-01')).toEqual(['2026-03-27', '2026-04-24', '2026-05-29']);
    expect(next('FREQ=YEARLY', '2024-02-29')).toEqual(['2024-02-29', '2028-02-29', '2032-02-29']);
    expect(next('FREQ=DAILY;COUNT=5', '2026-03-29', 3, '2026-04-01')).toEqual(['2026-04-01', '2026-04-02']);
    expect(next('FREQ=DAILY;UNTIL=20260330', '2026-03-29')).toEqual(['2026-03-29', '2026-03-30']);
  });
});
