import { type Filter, passesFilters } from '@helico-tech/ui';
import { chance, nightStart, release, type Service, services, silence, stopped } from './services';

/*
 * Invented: what the 40 services wrote down in the three hours before, about 100,000 lines. Each second makes its own lines,
 * always the same ones, so the night goes on for as long as the page is open.
 */

const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;
export const logStart: number = nightStart - 3 * hour;

export const levels = [
  { id: 'error', label: 'Error' },
  { id: 'warning', label: 'Warning' },
  { id: 'info', label: 'Info' },
  { id: 'debug', label: 'Debug' },
] as const;
export const places = [
  { id: 'veldhaven', label: 'Veldhaven' },
  { id: 'sundholm', label: 'Sundholm' },
  { id: 'reserve', label: 'Reserve' },
] as const;
export const answers = [
  { id: 'fine', label: 'Done (2xx)' },
  { id: 'refused', label: 'Refused (4xx)' },
  { id: 'failed', label: 'Failed (5xx)' },
  { id: 'none', label: 'No request' },
] as const;

export interface LogLine {
  /** Its second, and its place in it. */
  id: string;
  time: number;
  /** Places in `levels`, `services`, `places` and `answers`. */
  level: number;
  service: number;
  place: number;
  answer: number;
  /** The code of the answer. `null` for a line that is not about a request. */
  code: number | null;
  /** Milliseconds. */
  took: number | null;
  text: string;
  /** The same for all lines of one request, also of other services. */
  request: string;
}

const [error, warning, info, debug] = [0, 1, 2, 3];
const placeOf = (id: string): number => services.findIndex((service) => service.id === id);

/** A service that is asked more writes more, but not a hundred times more. */
const weights = services.map(({ usual }) => Math.sqrt(usual.requests));
const allWeights = weights.reduce((sum, one) => sum + one, 0);
/** For a number from 0 to 1 the service, without going through all of them for each line. */
const byChance = (() => {
  const table: number[] = [];
  for (const [index, weight] of weights.entries()) {
    const count = Math.round((weight / allWeights) * 2000);
    for (let one = 0; one < count; one += 1) table.push(index);
  }
  return table;
})();

type Words = (number: number, service: Service) => string;
const seat = (number: number): string => `${1 + (number % 42)}${'ABCDEF'[number % 6]}`;
const crossing = (number: number): string => ['SK 112', 'SU 740', 'OB 415', 'LZ 830', 'NV 206', 'KR 905'][number % 6]!;
const ordinary: Readonly<Record<string, readonly Words[]>> = {
  tickets: [
    (number) => `GET /crossings/${crossing(number).replace(' ', '-')}/seats`,
    (number) => `Seat ${seat(number)} on ${crossing(number)} is held for 10 minutes`,
    (number) => `POST /orders, order VH-${100_000 + (number % 899_999)}`,
    (number) => `Order VH-${100_000 + (number % 899_999)} is confirmed`,
    (number) => `GET /fares?route=${crossing(number).slice(0, 2)}&date=2026-12-27`,
  ],
  money: [
    (number) => `Card payment of €${(8 + (number % 14_000) / 100).toFixed(2)} was approved`,
    (number) => `POST /payments/pay_${(number % 0xff_ffff).toString(16)}/confirm`,
    (number) => `Batch ${number % 400} of the bookkeeping is closed`,
    () => 'Asked the bank for the state of 12 payments',
  ],
  passengers: [
    (number) => `GET /timetable/${crossing(number).slice(0, 2).toLowerCase()}`,
    (number) => `GET /search?from=veldhaven&people=${1 + (number % 6)}`,
    (number) => `Signed in with a passkey, session ${(number % 0xf_ffff).toString(16)}`,
    (number) => `Message about ${crossing(number)} sent to ${20 + (number % 480)} people`,
    () => 'GET /account/trips',
  ],
  harbour: [
    (number) => `Position of ship ${1 + (number % 84)} received`,
    (number) => `Gate ${1 + (number % 9)} opened`,
    (number) => `Screen ${1 + (number % 60)} shows ${crossing(number)}, berth ${1 + (number % 4)}`,
    (number) => `Wind ${4 + (number % 5)} at buoy ${1 + (number % 12)}`,
    () => 'GET /berths/today',
  ],
  shared: [
    (number) => `Query seats_by_crossing took ${2 + (number % 17)} ms`,
    (number) => `Took ${1 + (number % 40)} messages from the queue ticket-events`,
    (number) => `Connection ${number % 200} is used again`,
    (number) => `Saved /passes/${(number % 0xff_ffff).toString(16)}.pdf`,
    (number) => `Night job ${number % 32} is done`,
  ],
};
const details: readonly Words[] = [
  (number) => `Cache hit for key ${(number % 0xff_ffff).toString(16)}`,
  (number) => `Read the settings again, version ${number % 90}`,
  (number, { copies }) => `Copy ${1 + (number % copies)} is healthy`,
];
const smallTroubles: readonly Words[] = [
  () => 'Second try after a lost connection, this one worked',
  (number) => `Answer was larger than usual: ${200 + (number % 900)} kB`,
  (number) => `Too many requests from one address, ${5 + (number % 40)} were refused`,
];

const [ticketApi, bookings, payments, database, seatMaps, tides, queue] = [
  'ticket-api',
  'bookings',
  'payments',
  'ticket-database',
  'seat-maps',
  'tides',
  'queue',
].map(placeOf) as [number, number, number, number, number, number, number];

/** 40 kB in one line, as happens when somebody writes down a whole message. */
const hugeLine = (): string =>
  `Message is too large, not sent: {"kind":"passenger-list","people":[${Array.from(
    { length: 800 },
    (_, index) => `{"seat":"${seat(index)}","ticket":"VH-${100_000 + index * 37}","boarded":false}`,
  ).join(',')}]}`;

function linesOf(time: number, calm: boolean): LogLine[] {
  const at = Math.round((time - logStart) / second);
  const random = (row: number, column: number): number => chance(at * 41 + row, column);
  const lines: Omit<LogLine, 'id'>[] = [];
  const add = (row: number, line: Partial<LogLine> & Pick<LogLine, 'level' | 'service' | 'text'>): void => {
    const number = Math.floor(random(row, 8) * 0xffff_ffff);
    lines.push({
      time: time + Math.floor(random(row, 9) * second),
      place: random(row, 10) < 0.62 ? 0 : random(row, 11) < 0.93 ? 1 : 2,
      answer: line.code === undefined || line.code === null ? 3 : line.code >= 500 ? 2 : line.code >= 400 ? 1 : 0,
      code: null,
      took: null,
      request: number.toString(16).padStart(8, '0'),
      ...line,
    });
  };

  // Fewer people buy a ticket at two in the morning than at eleven in the evening.
  const quiet = 10.6 - ((time - logStart) / (3 * hour)) * 3.2;
  const count = Math.max(1, Math.round(quiet + (random(0, 1) - 0.5) * 5));
  for (let row = 1; row <= count; row += 1) {
    const place = byChance[Math.floor(random(row, 2) * byChance.length)]!;
    const service = services[place]!;
    if (!calm && place === tides && time >= stopped) continue;
    if (!calm && place === seatMaps && time >= silence.from && time < silence.to) continue;
    const [luck, number] = [random(row, 3), Math.floor(random(row, 4) * 1_000_000)];
    const words = (list: readonly Words[]): string => list[number % list.length]!(number, service);
    if (luck < 0.17) add(row, { level: debug, service: place, text: words(details) });
    else if (luck > 0.988) {
      add(row, {
        level: warning,
        service: place,
        text: words(smallTroubles),
        code: 429,
        took: Math.round(service.usual.answer),
      });
    } else if (luck > 0.9862) {
      add(row, {
        level: error,
        service: place,
        text: 'Answer did not come in time, gave up',
        code: 504,
        took: service.limit * 2,
      });
    } else {
      const text = words(ordinary[service.group]!);
      const isRequest = /^(?:GET|POST)/.test(text);
      const code = text.startsWith('POST') ? 201 : luck > 0.96 ? 404 : 200;
      add(row, {
        level: info,
        service: place,
        text,
        ...(isRequest ? { code, took: Math.round(service.usual.answer * (0.5 + random(row, 5))) } : {}),
      });
    }
  }
  if (calm) return finish(lines, at);

  if (time === stopped) {
    add(50, { level: error, service: tides, text: 'Out of memory while reading tide-tables-2027.csv, stopped' });
  } else if (time > stopped && (time - stopped) % (5 * minute) === 0) {
    add(50, { level: error, service: tides, text: 'Did not start: tide-tables-2027.csv has 0 rows' });
  }
  if (time === release.time) {
    add(51, { level: info, service: ticketApi, text: `Release ${release.name} is on its way, 13 copies` });
    add(52, { level: info, service: ticketApi, text: 'Dropped the index seats_by_crossing, it is not used any more' });
  }
  if (time === release.time + 90 * second) {
    add(53, { level: info, service: ticketApi, text: `Release ${release.name} runs on all copies` });
  }
  if (time === release.time + 5 * minute) add(54, { level: warning, service: queue, text: hugeLine() });
  if (time > release.time) {
    const part = Math.min(1, (time - release.time) / (7 * minute));
    const more = Math.round(part * 9 * (0.6 + random(60, 1) * 0.8));
    for (let row = 61; row < 61 + more; row += 1) {
      // Up to three lines are of one request: the database is slow, so the ticket API is, so nobody can pay.
      const [group, link] = [200 + Math.floor((row - 61) / 3), (row - 61) % 3];
      const number = Math.floor(random(group, 4) * 1_000_000);
      const took = Math.round(500 + part * 2400 * (0.5 + random(group, 5)));
      const isRefused = random(group, 3) < 0.55;
      const line = {
        request: Math.floor(random(group, 8) * 0xffff_ffff)
          .toString(16)
          .padStart(8, '0'),
        time: time + Math.floor(random(group, 9) * 0.8 * second) + link * 90,
        place: random(group, 10) < 0.7 ? 0 : 1,
      };
      if (link === 0) {
        add(row, {
          ...line,
          level: warning,
          service: database,
          text: `Slow query: seats_by_crossing took ${took} ms, read ${(1.9 + (number % 90) / 100).toFixed(2)} million rows`,
          took,
        });
      } else if (link === 1 && !isRefused) {
        add(row, {
          ...line,
          level: warning,
          service: ticketApi,
          text: `GET /crossings/${crossing(number).replace(' ', '-')}/seats took longer than 800 ms`,
          code: 200,
          took: took + 40,
        });
      } else if (link === 1 || !isRefused) {
        add(row, {
          ...line,
          level: error,
          service: link === 1 ? ticketApi : bookings,
          text: 'No free connection to the ticket database after 3,000 ms',
          code: 503,
          took: 3000,
        });
      } else {
        add(row, {
          ...line,
          level: error,
          service: payments,
          text: `Order VH-${100_000 + (number % 899_999)} was not paid: the ticket API did not answer`,
          code: 502,
          took: 5000,
        });
      }
    }
  }
  return finish(lines, at);
}

const finish = (lines: readonly Omit<LogLine, 'id'>[], at: number): LogLine[] =>
  lines
    .toSorted((one, other) => one.time - other.time)
    .map((line, index) => Object.assign(line, { id: `${at}-${index}` }));

interface Pages {
  /** The oldest first. */
  lines: LogLine[];
  until: number;
}
const written = new Map<boolean, Pages>();

/** Everything up to a time, in whole seconds. Only what is new is made. */
function pagesUntil(time: number, calm: boolean): Pages {
  let pages = written.get(calm);
  if (!pages) {
    pages = { lines: [], until: logStart };
    written.set(calm, pages);
  }
  for (; pages.until + second <= time; pages.until += second) pages.lines.push(...linesOf(pages.until, calm));
  return pages;
}

/** The first line that is not before a time. */
function firstLine(lines: readonly LogLine[], time: number): number {
  let [low, high] = [0, lines.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (lines[middle]!.time < time) low = middle + 1;
    else high = middle;
  }
  return low;
}

export interface LogQuestion {
  words: string;
  filters: readonly Filter[];
  /** A part of the time. */
  range: readonly [from: number, to: number] | null;
  /** Lines that came later are not in the answer. */
  until: number;
  calm: boolean;
}

export const logFields = ['level', 'service', 'place', 'answer'] as const;
export type LogField = (typeof logFields)[number];
const valuesOf: Readonly<Record<LogField, readonly { id: string }[]>> = {
  level: levels,
  service: services,
  place: places,
  answer: answers,
};

export interface LogAnswer {
  /** The newest first. */
  lines: readonly LogLine[];
  /** Of every value how many lines have it, with all filters but those on its own field. */
  counts: Readonly<Record<LogField, readonly number[]>>;
  /** One bucket a minute, of the whole night. */
  edges: readonly number[];
  /** By level, for each bucket. */
  buckets: readonly (readonly number[])[];
}

/** Goes over all lines once. 100,000 of them take some ten milliseconds. */
export function askLog({ words, filters, range, until, calm }: LogQuestion): LogAnswer {
  const { lines } = pagesUntil(until, calm);
  const end = firstLine(lines, until);
  const allowed = logFields.map((field) => {
    const own = filters.filter((filter) => filter.field === field);
    return valuesOf[field].map(({ id }) => passesFilters(own, () => id));
  });
  const counts = logFields.map((field) => valuesOf[field].map(() => 0));
  const wide = Math.max(1, Math.ceil((until - logStart) / minute));
  const buckets = levels.map(() => Array.from({ length: wide }, () => 0));
  const wanted = words.trim().toLowerCase();
  const found: LogLine[] = [];
  for (let index = end - 1; index >= 0; index -= 1) {
    const line = lines[index]!;
    if (wanted !== '' && !line.text.toLowerCase().includes(wanted) && !line.request.startsWith(wanted)) continue;
    const values = [line.level, line.service, line.place, line.answer];
    let [refusals, refusedBy] = [0, -1];
    for (let field = 0; field < 4; field += 1) {
      if (allowed[field]![values[field]!]) continue;
      refusals += 1;
      refusedBy = field;
    }
    if (refusals > 1) continue;
    if (refusals === 0) buckets[line.level]![Math.floor((line.time - logStart) / minute)]! += 1;
    if (range && (line.time < range[0] || line.time >= range[1])) continue;
    if (refusals === 0) found.push(line);
    for (let field = 0; field < 4; field += 1) {
      if (refusals === 0 || refusedBy === field) counts[field]![values[field]!]! += 1;
    }
  }
  return {
    lines: found,
    counts: { level: counts[0]!, service: counts[1]!, place: counts[2]!, answer: counts[3]! },
    edges: Array.from({ length: wide + 1 }, (_, index) => logStart + index * minute),
    buckets,
  };
}

/** One line, and the others of the same request around it. */
export function lineOf(id: string, until: number, calm: boolean): LogLine | undefined {
  const at = Number.parseInt(id, 10);
  if (!Number.isFinite(at)) return undefined;
  const { lines } = pagesUntil(until, calm);
  const start = logStart + at * second;
  for (let index = firstLine(lines, start); index < lines.length && lines[index]!.time < start + second; index += 1) {
    if (lines[index]!.id === id) return lines[index];
  }
  return undefined;
}

/** What the program was doing when it went wrong. */
export const traceOf = ({ service, text }: LogLine): string =>
  [
    `Error: ${text}`,
    `    at ask (${services[service]!.id}/src/connection.ts:88:13)`,
    `    at seatsOf (${services[service]!.id}/src/seats.ts:41:20)`,
    `    at answer (${services[service]!.id}/src/server.ts:212:7)`,
  ].join('\n');
