/*
 * Invented: the 40 programs behind the ferries, on one night. At 02:14 the ticket service got a new version, and from then
 * on it answers more and more slowly. What needs it gets slower too. One service stands still, and one sent no numbers for
 * four minutes. With `calm` nothing of this happens.
 *
 * Each number follows from its service and its time alone, so a minute and an hour show the same night, and a picture made
 * twice is the same.
 */

const second = 1000;
const minute = 60 * second;

export const nightStart: number = Date.UTC(2026, 11, 27, 2, 26);
export const release = { time: Date.UTC(2026, 11, 27, 2, 14), name: '4.12' } as const;
export const silence = { from: Date.UTC(2026, 11, 27, 2, 16), to: Date.UTC(2026, 11, 27, 2, 20) } as const;
export const stopped: number = Date.UTC(2026, 11, 27, 1, 52);

export type ServiceMeasure = 'answer' | 'errors' | 'processor' | 'requests';

export interface Service {
  id: string;
  name: string;
  group: string;
  team: string;
  version: string;
  /** How many copies of it run. */
  copies: number;
  /** On an ordinary night: a second, milliseconds, and parts of 1. */
  usual: Readonly<Record<ServiceMeasure, number>>;
  /** Milliseconds. Slower than this is too slow. */
  limit: number;
}

/** More of its answers than this may not go wrong. */
export const errorLimit = 0.01;

type Facts = readonly [name: string, requests: number, answer: number, limit: number];
const groups: readonly { id: string; title: string; team: string; services: readonly Facts[] }[] = [
  {
    id: 'tickets',
    title: 'Tickets',
    team: 'Ticket shop',
    services: [
      ['Ticket API', 420, 190, 800],
      ['Bookings', 160, 170, 800],
      ['Seat maps', 210, 90, 400],
      ['Fares', 240, 40, 200],
      ['Refunds', 6, 310, 1500],
      ['Season tickets', 18, 120, 600],
      ['Boarding passes', 34, 220, 1000],
      ['Groups', 3, 260, 1200],
    ],
  },
  {
    id: 'money',
    title: 'Money',
    team: 'Payments',
    services: [
      ['Payments', 52, 340, 1000],
      ['Card terminals', 24, 280, 1000],
      ['Invoices', 9, 420, 2000],
      ['Exchange rates', 12, 60, 400],
      ['Gift cards', 4, 110, 600],
      ['Bookkeeping', 7, 510, 2500],
      ['Taxes', 5, 130, 800],
      ['Payouts', 2, 640, 3000],
    ],
  },
  {
    id: 'passengers',
    title: 'Passengers',
    team: 'Website and app',
    services: [
      ['Website', 640, 85, 400],
      ['App', 380, 70, 400],
      ['Search', 190, 140, 500],
      ['Sign-in', 75, 160, 600],
      ['Accounts', 88, 90, 400],
      ['Messages', 46, 210, 1000],
      ['Lost property', 1, 180, 1000],
      ['Reviews', 8, 150, 800],
    ],
  },
  {
    id: 'harbour',
    title: 'Harbour',
    team: 'Harbour office',
    services: [
      ['Timetable', 130, 45, 300],
      ['Berths', 14, 75, 400],
      ['Gates', 58, 30, 200],
      ['Crew rota', 5, 190, 1000],
      ['Ship positions', 96, 55, 300],
      ['Weather', 11, 240, 1500],
      ['Tides', 9, 120, 800],
      ['Boarding screens', 72, 35, 300],
    ],
  },
  {
    id: 'shared',
    title: 'Shared',
    team: 'Platform',
    services: [
      ['Ticket database', 1900, 8, 50],
      ['Passenger database', 1100, 6, 50],
      ['Queue', 760, 4, 50],
      ['Files', 84, 60, 400],
      ['Mail', 21, 330, 2000],
      ['Printers', 3, 450, 3000],
      ['Copies of data', 16, 900, 5000],
      ['Night jobs', 13, 700, 4000],
    ],
  },
];

const idOf = (name: string): string => name.toLowerCase().replaceAll(' ', '-');

export const serviceGroups: readonly { id: string; title: string }[] = groups.map(({ id, title }) => ({ id, title }));

export const services: readonly Service[] = groups.flatMap(({ id, team, services: own }) =>
  own.map(([name, requests, answer, limit], index) => ({
    id: idOf(name),
    name,
    group: id,
    team,
    version:
      name === 'Ticket API'
        ? release.name
        : `${1 + ((name.length * 7 + index) % 6)}.${(name.length * 5 + index * 3) % 24}`,
    copies: Math.max(2, Math.round(Math.sqrt(requests) / 1.6)),
    limit,
    usual: {
      requests,
      answer,
      errors: 0.0008 + ((name.length * 13) % 9) / 6000,
      processor: 0.22 + ((name.length * 11 + index) % 10) / 40,
    },
  })),
);

/** From 0 to 1, always the same for the same two numbers. */
export function chance(one: number, other: number): number {
  let hash = Math.imul(one ^ 0x9e37_79b9, 0x85eb_ca6b) ^ Math.imul(other + 0x7f4a_7c15, 0xc2b2_ae35);
  hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b_3c6d);
  hash = Math.imul(hash ^ (hash >>> 12), 0x297a_2d39);
  return ((hash ^ (hash >>> 15)) >>> 0) / 4_294_967_296;
}

/** Goes up and down around 0, at most 1 away from it, with one turn in about `length` milliseconds. */
function sway(seed: number, time: number, length: number): number {
  const place = time / length;
  const step = Math.floor(place);
  const part = place - step;
  const smooth = part * part * (3 - 2 * part);
  // Too large for the whole numbers in which `chance` counts.
  const own = step % 1_000_003;
  return (chance(seed, own) * (1 - smooth) + chance(seed, own + 1) * smooth) * 2 - 1;
}

/** How far the trouble is, from 0 to 1. It comes in some minutes, and not at once. */
function troubleAt(time: number): number {
  const part = Math.min(1, Math.max(0, (time - release.time) / (7 * minute)));
  return part * part * (3 - 2 * part);
}

/** What the new version does to it, at its worst: a factor, and for errors and the processor a part that is added. */
const hurt: Readonly<Record<string, Readonly<Record<ServiceMeasure, number>>>> = {
  'ticket-api': { requests: 1.35, answer: 9.6, errors: 0.032, processor: 0.48 },
  bookings: { requests: 0.82, answer: 6.2, errors: 0.014, processor: 0.1 },
  payments: { requests: 0.78, answer: 3.9, errors: 0.017, processor: 0.04 },
  'ticket-database': { requests: 1.5, answer: 3.4, errors: 0, processor: 0.43 },
};

const seeds = new Map(services.map(({ id }, index) => [id, (index + 1) * 97]));
const measureSeeds: Readonly<Record<ServiceMeasure, number>> = { requests: 1, answer: 2, errors: 3, processor: 4 };

/** One number at one time. `null` when nothing was measured. */
export function measureAt(service: Service, measure: ServiceMeasure, time: number, calm: boolean): number | null {
  const { id } = service;
  if (!calm && id === 'seat-maps' && time >= silence.from && time < silence.to) return null;
  if (!calm && id === 'tides' && time >= stopped) return measure === 'requests' ? 0 : null;
  return normalAt(service, measure, time) * factorAt(id, measure, time, calm) + addedAt(id, measure, time, calm);
}

const factorAt = (id: string, measure: ServiceMeasure, time: number, calm: boolean): number => {
  const own = calm ? undefined : hurt[id];
  if (!own || measure === 'errors' || measure === 'processor') return 1;
  return 1 + (own[measure] - 1) * troubleAt(time);
};
const addedAt = (id: string, measure: ServiceMeasure, time: number, calm: boolean): number => {
  const own = calm ? undefined : hurt[id];
  if (!own || (measure !== 'errors' && measure !== 'processor')) return 0;
  return own[measure] * troubleAt(time) * (1 + 0.2 * sway(seeds.get(id)! + 50, time, 9 * second));
};

function normalAt({ id, usual }: Service, measure: ServiceMeasure, time: number): number {
  const seed = seeds.get(id)! * 5 + measureSeeds[measure];
  const wide = measure === 'errors' ? 2.2 : 1;
  const value =
    1 +
    wide *
      (0.05 * sway(seed, time, 0.4 * second) +
        0.07 * sway(seed + 1000, time, 6 * second) +
        0.08 * sway(seed + 2000, time, 70 * second) +
        0.09 * sway(seed + 3000, time, 13 * minute));
  return Math.max(0, usual[measure] * value);
}

/** The same hour a week earlier, when nothing was wrong. */
export const weekBefore = (service: Service, measure: ServiceMeasure, time: number): number =>
  normalAt(service, measure, time - 7 * 24 * 60 * minute);

export type Health = 'down' | 'slow' | 'well';

export interface Reading {
  service: Service;
  health: Health;
  requests: number | null;
  answer: number | null;
  errors: number | null;
  processor: number | null;
}

export function readingOf(service: Service, time: number, calm: boolean): Reading {
  const [requests, answer, errors, processor] = (['requests', 'answer', 'errors', 'processor'] as const).map(
    (measure) => measureAt(service, measure, time, calm),
  );
  let health: Health = 'well';
  if (requests === 0) health = 'down';
  else if ((answer ?? 0) > service.limit || (errors ?? 0) > errorLimit) health = 'slow';
  return {
    service,
    health,
    requests: requests ?? null,
    answer: answer ?? null,
    errors: errors ?? null,
    processor: processor ?? null,
  };
}

export interface NightTotals {
  requests: number;
  errors: number;
  answer: number;
  trouble: number;
}

/** Of all services together. Those with many requests count for more. */
export function totalsAt(time: number, calm: boolean): NightTotals {
  let [requests, errors, answer, trouble] = [0, 0, 0, 0];
  for (const service of services) {
    const one = readingOf(service, time, calm);
    if (one.health !== 'well') trouble += 1;
    // What the services ask each other is no question of a passenger.
    if (service.group === 'shared' || one.requests === null) continue;
    requests += one.requests;
    errors += one.requests * (one.errors ?? 0);
    answer += one.requests * (one.answer ?? 0);
  }
  return { requests, errors: errors / requests, answer: answer / requests, trouble };
}
export function totalsBefore(time: number): Omit<NightTotals, 'trouble'> {
  let [requests, errors, answer] = [0, 0, 0];
  for (const service of services) {
    if (service.group === 'shared') continue;
    const own = weekBefore(service, 'requests', time);
    requests += own;
    errors += own * weekBefore(service, 'errors', time);
    answer += own * weekBefore(service, 'answer', time);
  }
  return { requests, errors: errors / requests, answer: answer / requests };
}

export interface ServiceDay {
  time: number;
  health: Health;
  /** How long it was not well. */
  minutes: number;
}

/** The 90 days before today, the oldest first. */
export const daysBefore = ({ id }: Service): readonly ServiceDay[] =>
  Array.from({ length: 90 }, (_, index) => {
    const luck = chance(seeds.get(id)! + 7000, index);
    const health = luck < 0.012 ? 'down' : luck < 0.045 ? 'slow' : 'well';
    return {
      time: Date.UTC(2026, 11, 27) - (90 - index) * 24 * 60 * minute,
      health,
      minutes: health === 'well' ? 0 : 3 + Math.round(chance(seeds.get(id)! + 8000, index) * 70),
    };
  });
