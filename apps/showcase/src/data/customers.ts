/** Invented customers of Veldhaven Ferries: companies that book for their people and their trucks. For tables with many rows. */

export interface Customer {
  id: string;
  name: string;
  contact: string;
  city: string;
  country: string;
  status: 'active' | 'blocked' | 'late' | 'trial';
  plan: 'Freight' | 'Harbour' | 'Island' | 'Season';
  currency: Currency;
  /** In the currency of the customer. Two currencies are never added. */
  balance: number;
  turnover: number;
  limit: number;
  crossings: number;
  cancelled: number;
  vehicles: number;
  people: number;
  discount: number;
  since: string;
  lastCrossing: string;
  invoice: string;
  terminal: string;
  route: string;
  manager: string;
  /** Who said how it goes. Not everybody did. */
  score: number | null;
  open: number;
}

export type Currency = 'EUR' | 'ISK' | 'JPY' | 'KWD' | 'NOK' | 'SEK' | 'TND' | 'USD';
/** How many digits stand behind the point. */
export const currencyDigits: Readonly<Record<Currency, number>> = {
  EUR: 2,
  ISK: 0,
  JPY: 0,
  KWD: 3,
  NOK: 2,
  SEK: 2,
  TND: 3,
  USD: 2,
};

const first = [
  'Anker',
  'Bries',
  'Duin',
  'Eiland',
  'Fjord',
  'Golf',
  'Haven',
  'Kade',
  'Lood',
  'Noorder',
  'Schelp',
  'Zilt',
];
const second = [
  'bakkerij',
  'bouw',
  'fruit',
  'hout',
  'koeling',
  'logistiek',
  'muziek',
  'post',
  'reizen',
  'textiel',
  'vis',
];
const people = [
  'Aino Berg',
  'Bas Oosterling',
  'Chidi Nwosu',
  'Elif Şahin',
  'Jonas Lindqvist',
  'Mei Hoshino',
  'Sara Haddad',
];
const cities = ['Veldhaven', 'Sundholm', 'Kråkvik', 'Øster', 'Lindhamn', 'Westkapel', 'Norrvik'];
const countries = ['Netherlands', 'Norway', 'Sweden', 'Denmark', 'Iceland', 'Japan', 'Kuwait', 'Tunisia'];
const currencies: readonly Currency[] = ['EUR', 'NOK', 'SEK', 'EUR', 'ISK', 'JPY', 'KWD', 'TND', 'USD'];
const states: readonly Customer['status'][] = [
  'active',
  'active',
  'active',
  'trial',
  'active',
  'late',
  'active',
  'blocked',
];
const plans: readonly Customer['plan'][] = ['Harbour', 'Freight', 'Island', 'Season'];
const terminals = ['North pier', 'South pier', 'Old harbour'];

/** The same numbers each time, so that a picture and a test see the same rows. */
function numbers(seed: number): (most: number) => number {
  let state = seed;
  return (most) => {
    state = (Math.imul(state ^ (state >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return state % most;
  };
}

const twoDigits = (value: number): string => String(value).padStart(2, '0');

export function makeCustomers(count: number): readonly Customer[] {
  return Array.from({ length: count }, (_, index) => {
    const next = numbers(index * 7919 + 17);
    const pick = <Value>(list: readonly Value[]): Value => list[next(list.length)]!;
    const currency = pick(currencies);
    const digits = 10 ** currencyDigits[currency];
    const amount = (most: number): number => next(most * digits) / digits;
    const city = pick(cities);
    return {
      id: `C-${String(index + 1).padStart(6, '0')}`,
      name: `${pick(first)}${pick(second)} ${index + 1}`,
      contact: pick(people),
      city,
      country: pick(countries),
      status: pick(states),
      plan: pick(plans),
      currency,
      balance: amount(90_000) - (next(5) === 0 ? 20_000 : 0),
      turnover: amount(4_000_000),
      limit: (next(20) + 1) * 5000,
      crossings: next(900),
      cancelled: next(40),
      vehicles: next(120),
      people: next(2400),
      discount: next(30) / 100,
      since: `${2006 + next(20)}-${twoDigits(next(12) + 1)}-${twoDigits(next(28) + 1)}`,
      lastCrossing: `2026-${twoDigits(next(12) + 1)}-${twoDigits(next(28) + 1)}`,
      invoice: `F-${100_000 + next(900_000)}`,
      terminal: pick(terminals),
      route: `${city} – ${pick(cities)}`,
      manager: pick(people),
      score: next(6) === 0 ? null : next(51) / 10 + 5,
      open: next(9),
    };
  });
}
