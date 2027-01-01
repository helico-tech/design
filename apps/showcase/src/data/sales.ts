import { ships } from './ferries';
import { numbersFrom } from './metrics';

/*
 * Invented: half a year of tickets and crossings of Veldhaven Ferries, up to a Saturday afternoon in December. Every number
 * of the page is added up from the same tickets and the same crossings, so they always agree with each other.
 *
 * What happens in it: a rush in the morning and the evening, busy weekends, the autumn holidays and Christmas; two storms;
 * two days on which the ships sent no reports; a new route; and a new way of boarding, after which ships with cars leave
 * later than before.
 */

const hour = 3_600_000;
const day = 24 * hour;

/** The clock of the harbour is that of UTC, on every page. */
const today = Date.UTC(2026, 11, 26);
export const salesNow: number = today + 15 * hour + 40 * 60_000;
const daysKnown = 26 * 7 + 1;
export const salesStart: number = today - (daysKnown - 1) * day;
/** The hour that is not over yet is the last one. */
const hoursKnown = Math.ceil((salesNow - salesStart) / hour);

const hourOf = (time: number): number => Math.floor((time - salesStart) / hour);
const timeOf = (index: number): number => salesStart + index * hour;
const dayOf = (month: number, date: number, clock = 0): number => hourOf(Date.UTC(2026, month - 1, date, clock));

/** Things that people must know to read the charts. */
export const salesEvents = {
  silence: { from: dayOf(11, 17, 6), to: dayOf(11, 19, 9) },
  boarding: dayOf(11, 24, 5),
  storm: { from: dayOf(12, 8, 14), to: dayOf(12, 10, 20) },
  northClosed: dayOf(12, 25, 18),
} as const;

export interface Route {
  id: string;
  /** Where it goes. All of them start in Veldhaven. */
  name: string;
  north: boolean;
  cars: boolean;
  perDay: number;
  seats: number;
  /** How full an ordinary crossing is, from 0 to 1. */
  fill: number;
  /** Euros for one adult. */
  fare: number;
  /** Minutes late on an ordinary day. */
  late: number;
  /** The first hour on which it sold tickets. */
  opened: number;
}

type RouteFacts = readonly [
  name: string,
  land: 'north' | 'south',
  cars: boolean,
  perDay: number,
  seats: number,
  fill: number,
  fare: number,
  late: number,
];
const facts: readonly RouteFacts[] = [
  ['Sundholm', 'south', true, 9, 640, 0.62, 24, 2.6],
  ['Oosterbaai', 'south', false, 12, 320, 0.66, 11, 1.8],
  ['Lisse aan Zee', 'south', false, 10, 320, 0.58, 13, 2.1],
  ['Kråkvik', 'north', true, 5, 450, 0.55, 38, 3.4],
  ['Skarholm', 'north', true, 6, 450, 0.61, 34, 3],
  ['Norvik', 'north', true, 5, 640, 0.48, 41, 3.8],
  ['Lillesund', 'north', false, 6, 240, 0.52, 29, 2.9],
  ['Ostrand', 'south', true, 7, 450, 0.51, 19, 2.4],
  ['Tarnby', 'south', false, 8, 240, 0.6, 9, 1.6],
  ['Grevenhavn', 'south', true, 6, 320, 0.57, 17, 2.7],
  ['Marsdorp', 'south', false, 9, 180, 0.63, 7, 1.5],
  ['Bjørkø', 'north', false, 3, 180, 0.44, 46, 4.1],
  ['Noorderhoofd', 'south', true, 5, 320, 0.42, 15, 2.2],
  ['Hvidsand', 'south', true, 4, 320, 0.38, 22, 3.6],
];

const idOf = (name: string): string =>
  name.toLowerCase().replaceAll('å', 'a').replaceAll('ø', 'o').replaceAll(' ', '-');

export const salesRoutes: readonly Route[] = facts.map(([name, land, cars, perDay, seats, fill, fare, late]) => ({
  id: idOf(name),
  name,
  north: land === 'north',
  cars,
  perDay,
  seats,
  fill,
  fare,
  late,
  opened: name === 'Hvidsand' ? dayOf(11, 2) : 0,
}));

/** How people buy, how much of the sales it is, and what a ticket costs there compared with the price on the board. */
export const channels = [
  { id: 'website', label: 'Website', share: 0.41, price: 0.95 },
  { id: 'app', label: 'App', share: 0.31, price: 0.93 },
  { id: 'office', label: 'Ticket office', share: 0.2, price: 1.05 },
  { id: 'agents', label: 'Travel agents', share: 0.08, price: 0.86 },
] as const;

export const delayReasons = [
  { id: 'weather', label: 'Weather' },
  { id: 'boarding', label: 'Boarding took longer' },
  { id: 'train', label: 'Waited for a train' },
  { id: 'harbour', label: 'Harbour was busy' },
  { id: 'engine', label: 'Repair on board' },
  { id: 'crew', label: 'Crew came late' },
] as const;
type ReasonId = (typeof delayReasons)[number]['id'];

export interface SailedCrossing {
  id: string;
  time: number;
  route: number;
  ship: string;
  passengers: number;
  /** Minutes. `null` when the ship sent no report. */
  delay: number | null;
  cancelled: boolean;
  reason: ReasonId | null;
}

/** Of 24 hours, how the tickets of a day are spread. The ticket offices are closed at night. */
const online = [1, 0.5, 0.3, 0.2, 0.4, 1.4, 4, 7.5, 8, 6, 5, 5.2, 6, 5, 4.4, 4.8, 6.4, 8.6, 8.8, 7.6, 6.2, 4.8, 3.4, 2];
const counter = [0, 0, 0, 0, 0, 1, 7, 11, 10, 7, 6, 6.5, 7, 6, 6, 7, 9, 10, 7, 4, 2, 0.5, 0, 0];
const shareOf = (list: readonly number[]): readonly number[] => {
  const sum = list.reduce((all, one) => all + one, 0);
  return list.map((one) => one / sum);
};
const [onlineShare, counterShare] = [shareOf(online), shareOf(counter)];
/** From Sunday to Saturday. */
const weekdays = [1.12, 0.84, 0.82, 0.86, 0.95, 1.24, 1.17];

/** Of an ordinary day. The rest of the year is quieter than summer, but the company grows. */
function seasonOf(date: number): number {
  const time = salesStart + date * day;
  const month = new Date(time).getUTCMonth();
  const isIn = (from: [number, number], to: [number, number]): boolean =>
    time >= Date.UTC(2026, from[0] - 1, from[1]) && time <= Date.UTC(2026, to[0] - 1, to[1]);
  let value = [0.8, 0.8, 0.85, 0.9, 1, 1.05, 1.1, 1.08, 0.94, 0.95, 0.93, 1][month]! * (1 + date * 0.0009);
  if (isIn([10, 17], [10, 25])) value *= 1.28;
  if (isIn([12, 18], [12, 23])) value *= 1.42;
  if (isIn([12, 25], [12, 25])) value *= 0.46;
  return value;
}

interface Books {
  /** Tickets, by route, then channel, then hour. */
  tickets: Uint16Array;
  crossings: readonly SailedCrossing[];
}

const [routeCount, channelCount] = [salesRoutes.length, channels.length];
const placeOf = (route: number, channel: number, index: number): number =>
  (route * channelCount + channel) * hoursKnown + index;

const isStorm = (index: number): boolean => index >= salesEvents.storm.from && index < salesEvents.storm.to;
const isClosed = (route: Route, index: number): boolean =>
  index < route.opened || (route.id === 'krakvik' && index >= salesEvents.northClosed);

function sellTickets(): Uint16Array {
  const next = numbersFrom(1905);
  const tickets = new Uint16Array(routeCount * channelCount * hoursKnown);
  const lastPart = (salesNow - timeOf(hoursKnown - 1)) / hour;
  const seasons = Array.from({ length: daysKnown }, (_, date) => seasonOf(date));
  for (const [place, route] of salesRoutes.entries()) {
    const perDay = route.perDay * route.seats * route.fill * 0.55;
    // A new route needs some weeks before people know it.
    const known = (date: number): number =>
      route.opened === 0 ? 1 : Math.min(1, Math.max(0, (date - route.opened / 24 + 3) / 40));
    for (const [column, { id, share }] of channels.entries()) {
      const spread = id === 'office' ? counterShare : onlineShare;
      for (let index = 0; index < hoursKnown; index += 1) {
        const luck = next();
        if (isClosed(route, index)) continue;
        const date = Math.floor(index / 24);
        const weekday = new Date(timeOf(index)).getUTCDay();
        let mean = perDay * share * spread[index % 24]! * weekdays[weekday]! * seasons[date]! * known(date);
        if (isStorm(index)) mean *= route.north ? 0.25 : 0.62;
        // The people who stayed at home travel later.
        else if (index >= salesEvents.storm.to && index < salesEvents.storm.to + 60) mean *= 1.24;
        if (index === hoursKnown - 1) mean *= lastPart;
        tickets[placeOf(place, column, index)] = Math.max(0, Math.round(mean + (luck - 0.5) * 3.4 * Math.sqrt(mean)));
      }
    }
  }
  return tickets;
}

function sail(): SailedCrossing[] {
  const next = numbersFrom(7_310);
  const all: SailedCrossing[] = [];
  /** Often a little and seldom much, as delays are. */
  const about = (mean: number): number => -Math.log(1 - next() * 0.999) * mean;
  for (let date = 0; date < daysKnown; date += 1) {
    const weekday = new Date(timeOf(date * 24)).getUTCDay();
    const season = seasonOf(date);
    for (const [place, route] of salesRoutes.entries()) {
      for (let number = 0; number < route.perDay; number += 1) {
        const minute = 370 + Math.round(((number + (place % 5) / 7) * (1010 / route.perDay)) / 5) * 5;
        const time = salesStart + date * day + minute * 60_000;
        const [luck, why, people, ship] = [next(), next(), next(), next()];
        if (time > salesNow) continue;
        const index = hourOf(time);
        if (index < route.opened) continue;
        const clock = index % 24;
        const parts: Record<ReasonId, number> = {
          weather: isStorm(index) ? about(route.north ? 44 : 19) : why < 0.03 ? about(9) : 0,
          boarding: about(
            route.late * (index >= salesEvents.boarding && route.cars ? 1.9 : 0.5) * (weekday === 5 ? 1.4 : 1),
          ),
          train: why > 0.94 ? about(15) : 0,
          harbour: about((clock >= 7 && clock <= 9) || (clock >= 16 && clock <= 18) ? 1.5 : 0.4),
          engine: why > 0.03 && why < 0.045 ? about(32) : 0,
          crew: why > 0.045 && why < 0.055 ? about(16) : 0,
        };
        const delay = Math.min(240, Math.round(Object.values(parts).reduce((sum, one) => sum + one, 0)));
        const [reason] = Object.entries(parts).toSorted(([, one], [, other]) => other - one)[0]! as [ReasonId, number];
        const isShut = route.id === 'krakvik' && index >= salesEvents.northClosed;
        const cancelled = isShut || (isStorm(index) ? luck < (route.north ? 0.64 : 0.16) : luck < 0.004);
        const isSilent = index >= salesEvents.silence.from && index < salesEvents.silence.to;
        const fits = ships.filter(({ passengers, cars }) => passengers >= route.seats && (cars > 0 || !route.cars));
        all.push({
          id: `${route.id}-${time}`,
          time,
          route: place,
          ship: (fits[Math.floor(ship * fits.length)] ?? ships[0]).name,
          passengers: Math.min(
            route.seats,
            Math.round(route.seats * route.fill * season * weekdays[weekday]! * (0.6 + people * 0.7)),
          ),
          delay: isSilent ? null : cancelled ? 0 : delay,
          cancelled,
          reason: cancelled ? 'weather' : delay >= 5 && !isSilent ? reason : null,
        });
      }
    }
  }
  return all.toSorted((one, other) => one.time - other.time);
}

let made: Books | undefined;
/** Made when somebody asks for the first time: other pages do not need it. */
function books(): Books {
  made ??= { tickets: sellTickets(), crossings: sail() };
  return made;
}

// ---- Questions --------------------------------------------------------------------------------------------------------

export interface SalesQuestion {
  /** Whole hours. `to` is the end of the last one. */
  from: number;
  to: number;
  /** Places in `salesRoutes` and in `channels`. */
  routes: readonly number[];
  channels: readonly number[];
}

export type SalesMeasure = 'cancelled' | 'delay' | 'onTime' | 'sales' | 'tickets';
export type SalesNumbers = Readonly<Record<SalesMeasure, number | null>>;

export interface SalesSeries {
  id: string;
  label: string;
  values: readonly (number | null)[];
}
export interface SalesPart {
  id: string;
  label: string;
  value: number;
}

export interface SalesAnswer {
  numbers: SalesNumbers;
  /** `null` when there is nothing before it to compare with. */
  before: SalesNumbers | null;
  /** What the axis of time shows, and the same for every chart. */
  axis: { from: number; to: number };
  /** One day, or one hour when the period is short. */
  step: number;
  times: readonly number[];
  /** The first time that is not over yet. */
  incompleteAfter: number | undefined;
  measures: Readonly<
    Record<SalesMeasure, { now: readonly (number | null)[]; before: readonly (number | null)[] | null }>
  >;
  byChannel: readonly SalesSeries[];
  punctual: readonly SalesSeries[];
  /** Every hour, and each value is of the 24 hours before it. */
  delays: { times: readonly number[]; series: readonly SalesSeries[] };
  reasons: readonly (SalesPart & { before: number | null })[];
  routes: readonly SalesPart[];
  channels: readonly SalesPart[];
  /** From Monday to Sunday, and then the 24 hours. */
  rush: readonly (readonly (number | null)[])[];
  kinds: readonly SalesPart[];
  funnel: readonly (SalesPart & { compare: number | null })[];
  /** Of the people who came for the first time in a month: how many came again so many months later. */
  comeBack: { months: readonly string[]; values: readonly (readonly (number | null)[])[] };
  /** The routes that leave on time the least. */
  watch: readonly (SalesPart & { values: readonly (number | null)[] })[];
  /** At least 15 minutes late, or cancelled. The latest first. */
  troubles: readonly SailedCrossing[];
}

interface Tally {
  sales: number;
  tickets: number;
  reported: number;
  onTime: number;
  late: number;
  cancelled: number;
  minutes: number;
}
const noTally = (): Tally => ({ sales: 0, tickets: 0, reported: 0, onTime: 0, late: 0, cancelled: 0, minutes: 0 });
/** Later than this is late, as the law says it. */
export const lateFrom = 5;

function numbersOf({ sales, tickets, reported, onTime, cancelled, minutes }: Tally): SalesNumbers {
  const sailed = reported - cancelled;
  return {
    sales: Math.round(sales),
    tickets,
    onTime: reported === 0 ? null : onTime / reported,
    delay: sailed === 0 ? null : minutes / sailed,
    cancelled: reported === 0 ? null : cancelled,
  };
}

const priceOf = (route: Route, channel: number, index: number): number => {
  const weekday = new Date(timeOf(index)).getUTCDay();
  return route.fare * channels[channel]!.price * (weekday === 0 || weekday === 6 ? 0.96 : 0.88);
};

/** The first crossing from a time on. */
function firstCrossing(crossings: readonly SailedCrossing[], time: number): number {
  let [low, high] = [0, crossings.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (crossings[middle]!.time < time) low = middle + 1;
    else high = middle;
  }
  return low;
}

function tallyOf({ from, to, routes, channels: chosen }: SalesQuestion, step: number): Tally[] {
  const { tickets, crossings } = books();
  const [first, last] = [hourOf(from), hourOf(to)];
  const wide = step / hour;
  const parts = Array.from({ length: Math.ceil((last - first) / wide) }, noTally);
  for (let index = first; index < last; index += 1) {
    const part = parts[Math.floor((index - first) / wide)]!;
    for (const route of routes) {
      for (const channel of chosen) {
        const count = tickets[placeOf(route, channel, index)] ?? 0;
        part.tickets += count;
        part.sales += count * priceOf(salesRoutes[route]!, channel, index);
      }
    }
  }
  for (let index = firstCrossing(crossings, from); index < crossings.length; index += 1) {
    const { time, route, delay, cancelled } = crossings[index]!;
    if (time >= to) break;
    if (delay === null || !routes.includes(route)) continue;
    const part = parts[Math.floor((time - from) / step)]!;
    part.reported += 1;
    if (cancelled) part.cancelled += 1;
    else {
      part.minutes += delay;
      if (delay < lateFrom) part.onTime += 1;
      else part.late += 1;
    }
  }
  return parts;
}

const sumOf = (parts: readonly Tally[]): Tally =>
  parts.reduce((sum, part) => {
    for (const key of Object.keys(sum) as (keyof Tally)[]) sum[key] += part[key];
    return sum;
  }, noTally());

/** Every hour the average of the 24 hours before it. A route that did not sail has none. */
function rollingDelays({ from, to, routes }: SalesQuestion): (number | null)[][] {
  const { crossings } = books();
  const [first, last] = [hourOf(from), hourOf(to)];
  const start = Math.max(0, first - 24);
  const [minutes, counts] = [routes, routes].map((all) => all.map(() => new Float64Array(last - start + 1)));
  for (let index = firstCrossing(crossings, timeOf(start)); index < crossings.length; index += 1) {
    const { time, route, delay, cancelled } = crossings[index]!;
    if (time >= to) break;
    const place = routes.indexOf(route);
    if (place === -1 || delay === null || cancelled) continue;
    minutes![place]![hourOf(time) - start]! += delay;
    counts![place]![hourOf(time) - start]! += 1;
  }
  return routes.map((_, place) => {
    const values: (number | null)[] = [];
    let [sum, count] = [0, 0];
    for (let index = 0; index < last - start; index += 1) {
      sum += minutes![place]![index]! - (index >= 24 ? minutes![place]![index - 24]! : 0);
      count += counts![place]![index]! - (index >= 24 ? counts![place]![index - 24]! : 0);
      if (index >= first - start) values.push(count === 0 ? null : Math.round((sum / count) * 10) / 10);
    }
    return values;
  });
}

const months = 'January February March April May June July August September October November'.split(' ');

function comingBack(routes: readonly number[]): (number | null)[][] {
  const loyalty =
    routes.reduce((sum, route) => sum + 1.25 - salesRoutes[route]!.fare / 90, 0) / Math.max(1, routes.length);
  const next = numbersFrom(routes.reduce((sum, route) => sum * 3 + route + 1, 41) % 100_000);
  return months.map((_, first) =>
    months.map((__, later) => {
      const luck = next();
      // The month in which they would come again has not been yet.
      if (first + later + 1 > 11 || routes.length === 0) return null;
      const month = first + later + 1;
      const holidays = month === 6 || month === 7 ? 1.3 : month === 11 ? 1.2 : 1;
      return Math.round((0.12 + 0.27 * 0.74 ** later) * loyalty * holidays * (0.88 + luck * 0.24) * 1000) / 1000;
    }),
  );
}

/**
 * How many weeks earlier the period is that it is compared with. Whole weeks, or a Saturday would stand beside a Friday, and
 * the weekend is what makes the numbers of a ferry.
 */
export const weeksBack = ({ from, to }: SalesQuestion): number => Math.ceil((to - from) / (7 * day));

/** Of a few crossings a day nobody can see anything. So each value is of the seven days, or the 24 hours, up to it. */
function smooth(parts: readonly Tally[], size: number): (number | null)[] {
  return parts.map((_, index) => {
    const near = parts.slice(Math.max(0, index - size + 1), index + 1);
    const [onTime, all] = [
      near.reduce((sum, one) => sum + one.onTime, 0),
      near.reduce((sum, one) => sum + one.reported, 0),
    ];
    return parts[index]!.reported === 0 && size === 7 ? null : all === 0 ? null : onTime / all;
  });
}

/** Answers one question. A few milliseconds for 90 days. */
export function askSales(question: SalesQuestion): SalesAnswer {
  const { from, to, routes, channels: chosen } = question;
  const { tickets, crossings } = books();
  const step = to - from <= 4 * day ? hour : day;
  const [first, last] = [hourOf(from), hourOf(to)];
  const parts = tallyOf(question, step);
  const total = sumOf(parts);

  const back = weeksBack(question) * 7 * day;
  const isOld = routes.some((route) => salesRoutes[route]!.opened <= hourOf(from - back));
  const earlier: SalesQuestion = { ...question, from: from - back, to: to - back };
  const partsBefore = from - back >= salesStart && isOld ? tallyOf(earlier, step) : null;
  const totalBefore = partsBefore && sumOf(partsBefore);

  // A day stands in the middle of its room, and an hour at its beginning, because that is how people name it.
  const times = parts.map((_, index) => from + index * step + (step === day ? day / 2 : 0));
  const axis =
    step === day
      ? { from, to: from + parts.length * day }
      : { from: from - hour / 2, to: from + (parts.length - 0.5) * hour };
  const now = parts.map(numbersOf);
  const then = partsBefore?.map(numbersOf);
  const measureOf = (id: SalesMeasure): SalesAnswer['measures'][SalesMeasure] => ({
    now: now.map((one) => one[id]),
    before: then ? then.map((one) => one[id]) : null,
  });

  const routeSales = routes.map((route) => ({
    route,
    value: tallySales(route, chosen, first, last),
  }));
  const ranked = routeSales.toSorted((one, other) => other.value - one.value);
  const busiest = ranked.slice(0, 6).map(({ route }) => route);
  const lines = rollingDelays({ ...question, routes: busiest });

  const channelParts = chosen.map((channel) => {
    const values = parts.map(() => 0);
    for (let index = first; index < last; index += 1) {
      const part = Math.floor(((index - first) * hour) / step);
      for (const route of routes) {
        const count = tickets[placeOf(route, channel, index)] ?? 0;
        values[part]! += count * priceOf(salesRoutes[route]!, channel, index);
      }
    }
    const { id, label } = channels[channel]!;
    return { id, label, values: values.map(Math.round) };
  });

  const reasonsIn = (start: number, end: number): Map<ReasonId, number> => {
    const found = new Map<ReasonId, number>();
    for (let index = firstCrossing(crossings, start); index < crossings.length; index += 1) {
      const { time, route, delay, reason, cancelled } = crossings[index]!;
      if (time >= end) break;
      if (reason && !cancelled && delay && routes.includes(route)) found.set(reason, (found.get(reason) ?? 0) + delay);
    }
    return found;
  };
  const [reasonsNow, reasonsBefore] = [reasonsIn(from, to), partsBefore && reasonsIn(earlier.from, earlier.to)];

  const [rushSum, rushCount] = [0, 1].map(() => Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0)));
  for (let index = first; index < last; index += 1) {
    const weekday = (new Date(timeOf(index)).getUTCDay() + 6) % 7;
    rushCount![weekday]![index % 24]! += 1;
    for (const route of routes) {
      for (const channel of chosen) rushSum![weekday]![index % 24]! += tickets[placeOf(route, channel, index)] ?? 0;
    }
  }

  const troubles: SailedCrossing[] = [];
  const punctuality = new Map(routes.map((route) => [route, { onTime: 0, all: 0 }]));
  for (let index = firstCrossing(crossings, from); index < crossings.length; index += 1) {
    const crossing = crossings[index]!;
    if (crossing.time >= to) break;
    const own = punctuality.get(crossing.route);
    if (!own || crossing.delay === null) continue;
    own.all += 1;
    if (!crossing.cancelled && crossing.delay < lateFrom) own.onTime += 1;
    if (crossing.cancelled || crossing.delay >= 15) troubles.push(crossing);
  }
  const watch = [...punctuality]
    .filter(([, { all }]) => all > 0)
    .toSorted(([, one], [, other]) => one.onTime / one.all - other.onTime / other.all)
    .slice(0, 4)
    .map(([route, { onTime, all }]) => ({
      id: salesRoutes[route]!.id,
      label: salesRoutes[route]!.name,
      value: onTime / all,
      values: smooth(tallyOf({ ...question, routes: [route], channels: [] }, step), step === day ? 7 : 24),
    }));

  const kindOf = (id: string, label: string, share: (route: Route) => number): SalesPart => ({
    id,
    label,
    value: routeSales.reduce(
      (sum, { route }) => sum + tallyTickets(route, chosen, first, last) * share(salesRoutes[route]!),
      0,
    ),
  });
  const kinds = [
    kindOf('adult', 'Adult', ({ cars }) => (cars ? 0.47 : 0.63)),
    kindOf('car', 'Car and driver', ({ cars }) => (cars ? 0.24 : 0)),
    kindOf('child', 'Child', () => 0.13),
    kindOf('bicycle', 'With a bicycle', ({ cars }) => (cars ? 0.07 : 0.13)),
    kindOf('pass', 'Season ticket', ({ cars }) => (cars ? 0.09 : 0.11)),
  ];
  // Rounding the kinds separately could gain or lose tickets.
  const left = total.tickets - kinds.reduce((sum, { value }) => sum + Math.floor(value), 0);
  const extra = new Set(
    kinds
      .toSorted((one, other) => (other.value % 1) - (one.value % 1))
      .slice(0, left)
      .map(({ id }) => id),
  );
  const digital = chosen.filter((channel) => channels[channel]!.id === 'website' || channels[channel]!.id === 'app');
  const funnelOf = (start: number, end: number): number[] => {
    const paid = routes.reduce((sum, route) => sum + tallyTickets(route, digital, start, end), 0) / 2.3;
    return [paid / 0.1335, paid / 0.401, paid / 0.783, paid].map(Math.round);
  };
  const [steps, stepsBefore] = [
    funnelOf(first, last),
    partsBefore && funnelOf(hourOf(earlier.from), hourOf(earlier.to)),
  ];
  const isOpen = to > salesNow;

  return {
    numbers: numbersOf(total),
    before: totalBefore && numbersOf(totalBefore),
    axis,
    step,
    times,
    incompleteAfter: isOpen ? times.at(-1) : undefined,
    measures: {
      sales: measureOf('sales'),
      tickets: measureOf('tickets'),
      onTime: measureOf('onTime'),
      delay: measureOf('delay'),
      cancelled: measureOf('cancelled'),
    },
    byChannel: channelParts,
    punctual: [
      { id: 'onTime', label: 'On time', values: parts.map(({ onTime, reported }) => (reported ? onTime : null)) },
      { id: 'late', label: 'Late', values: parts.map(({ late, reported }) => (reported ? late : null)) },
      { id: 'cancelled', label: 'Cancelled', values: parts.map((part) => (part.reported ? part.cancelled : null)) },
    ],
    delays: {
      times: Array.from({ length: last - first }, (_, index) => timeOf(first + index)),
      series: busiest.map((route, index) => ({
        id: salesRoutes[route]!.id,
        label: salesRoutes[route]!.name,
        values: lines[index]!,
      })),
    },
    reasons: delayReasons
      .map(({ id, label }) => ({
        id,
        label,
        value: reasonsNow.get(id) ?? 0,
        before: reasonsBefore ? (reasonsBefore.get(id) ?? 0) : null,
      }))
      .toSorted((one, other) => other.value - one.value),
    routes: ranked.map(({ route, value }) => ({ id: salesRoutes[route]!.id, label: salesRoutes[route]!.name, value })),
    channels: channelParts
      .map(({ id, label, values }) => ({ id, label, value: values.reduce((sum, one) => sum + one, 0) }))
      .toSorted((one, other) => other.value - one.value),
    rush: rushSum!.map((row, weekday) =>
      row.map((sum, clock) => (rushCount![weekday]![clock] ? Math.round(sum / rushCount![weekday]![clock]) : null)),
    ),
    kinds: kinds.map(({ id, label, value }) => ({ id, label, value: Math.floor(value) + (extra.has(id) ? 1 : 0) })),
    funnel:
      digital.length === 0
        ? []
        : ['Looked for a crossing', 'Chose one', 'Filled in the names', 'Paid'].map((label, index) => ({
            id: String(index),
            label,
            value: steps[index]!,
            compare: stepsBefore ? stepsBefore[index]! : null,
          })),
    comeBack: { months, values: comingBack(routes) },
    watch,
    troubles: troubles.toSorted((one, other) => other.time - one.time),
  };
}

function tallyTickets(route: number, chosen: readonly number[], first: number, last: number): number {
  const { tickets } = books();
  let sum = 0;
  for (const channel of chosen) {
    for (let index = first; index < last; index += 1) sum += tickets[placeOf(route, channel, index)] ?? 0;
  }
  return sum;
}

function tallySales(route: number, chosen: readonly number[], first: number, last: number): number {
  const { tickets } = books();
  let sum = 0;
  for (const channel of chosen) {
    for (let index = first; index < last; index += 1) {
      sum += (tickets[placeOf(route, channel, index)] ?? 0) * priceOf(salesRoutes[route]!, channel, index);
    }
  }
  return Math.round(sum);
}

export const salesPeriods = [
  { id: '24h', label: 'Last 24 hours', length: day },
  { id: '7d', label: 'Last 7 days', length: 7 * day },
  { id: '30d', label: 'Last 30 days', length: 30 * day },
  { id: '90d', label: 'Last 90 days', length: 90 * day },
] as const;

/** The end of the last hour that has something. */
export const salesEnd: number = timeOf(hoursKnown);

/** Whole days up to now, and a day itself is the 24 hours up to now. */
export function periodOf(id: string): { from: number; to: number } {
  const { length } = salesPeriods.find((one) => one.id === id) ?? salesPeriods[3];
  return { from: length === day ? salesEnd - day : today + day - length, to: salesEnd };
}
