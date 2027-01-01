import { crew } from './ferries';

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

const routes =
  'Veldhaven – Sundholm,Veldhaven – Oosterbaai,Veldhaven – Kråkvik,Veldhaven – Lisse aan Zee,Sundholm – Kråkvik'.split(
    ',',
  );
export type Currency = 'DKK' | 'EUR' | 'ISK' | 'JPY' | 'KWD' | 'NOK' | 'SEK' | 'TND' | 'USD';
/** How many digits stand behind the point. */
export const currencyDigits: Readonly<Record<Currency, number>> = {
  DKK: 2,
  EUR: 2,
  ISK: 0,
  JPY: 0,
  KWD: 3,
  NOK: 2,
  SEK: 2,
  TND: 3,
  USD: 2,
};
/** How much of it is worth one euro. For the order of amounts in different currencies, never for a sum. */
export const perEuro: Readonly<Record<Currency, number>> = {
  DKK: 7.5,
  EUR: 1,
  ISK: 150,
  JPY: 165,
  KWD: 0.35,
  NOK: 11.5,
  SEK: 11,
  TND: 3.4,
  USD: 1.15,
};

interface Land {
  country: string;
  currency: Currency;
  /** Of 100 customers. */
  share: number;
  cities: string;
  /** The beginning and the end of the name of a company. */
  names: string;
  trades: string;
  given: string;
  family: string;
}
/** Names are separated by commas. The towns are invented, and so are the companies and the people. */
const lands: readonly Land[] = [
  {
    country: 'Netherlands',
    currency: 'EUR',
    share: 44,
    cities: 'Veldhaven,Oosterbaai,Lisse aan Zee,Westkapel,Grauwe Sluis,Schelphoek,Nieuwe Haven,Uithaven',
    names:
      'Anker,Bries,Duin,Eiland,Golf,Kade,Lood,Noorder,Schelp,Zilt,Meeuw,Baken,Wadden,Helm,Stroom,Kruis,Oever,Polder,' +
      'Van Dijk,De Groot,Brouwer,Hoekstra,Kuipers,Van der Zee,Postma,Dekker,Molenaar,Terpstra',
    trades:
      ' Bakkerij, Bouw, Fruit, Houthandel, Koeling, Logistiek, Muziek, Post, Reizen, Textiel, Vis, Tuinplanten, Verhuizingen, Zuivel, Machines',
    given: 'Femke,Joris,Sanne,Willem,Esmée,Thijs,Maud,Ruben,Lotte,Pieter,Nadia,Daan',
    family: 'van Dijk,de Groot,Brouwer,Hoekstra,Kuipers,van der Zee,Postma,El Idrissi,Molenaar,Terpstra',
  },
  {
    country: 'Norway',
    currency: 'NOK',
    share: 19,
    cities: 'Kråkvik,Jarlsø,Fjellhavn,Birkenes,Andersund',
    names: 'Fjord,Nord,Skjær,Havn,Bre,Lofot,Ørne,Storm,Vestland,Myrvold,Haugen,Solberg,Lien,Kråk,Sund,Tind',
    trades: ' Fisk, Trevare, Transport, Bygg, Mat, Turbuss, Verft, Maskin, Lakseoppdrett, Møbler',
    given: 'Ingrid,Lars,Sigrid,Magnus,Astrid,Håkon,Solveig,Eirik,Marte,Odd',
    family: 'Myrvold,Haugen,Solberg,Lien,Bakke,Strand,Nygård,Ødegaard,Moen',
  },
  {
    country: 'Sweden',
    currency: 'SEK',
    share: 15,
    cities: 'Sundholm,Lindhamn,Norrvik,Middelsund',
    names: 'Norr,Sund,Björk,Ek,Skär,Lind,Söder,Strand,Älv,Berg,Lindqvist,Hallberg,Sjögren,Åkesson',
    trades: ' Åkeri, Snickeri, Bageri, Bygg, Resor, Trävaror, Maskin, Blommor, Kyl, Musik',
    given: 'Elsa,Nils,Maja,Oskar,Freja,Axel,Linnea,Gustav,Ebba,Sven',
    family: 'Lindqvist,Hallberg,Sjögren,Åkesson,Björk,Ekström,Norén,Wallin',
  },
  {
    country: 'Denmark',
    currency: 'DKK',
    share: 10,
    cities: 'Skarholm,Ravnkjær,Egmar',
    names: 'Øster,Vester,Klit,Sand,Hav,Mølle,Skov,Rav,Holm,Bøgh,Mikkelsen,Thorsen',
    trades: ' Vognmand, Bageri, Møbler, Fisk, Mejeri, Byg, Rejser, Tømmer',
    given: 'Signe,Rasmus,Karen,Mads,Ida,Søren,Astrid,Jens',
    family: 'Bøgh,Mikkelsen,Thorsen,Kjær,Holm,Lund,Østergaard',
  },
  {
    country: 'Iceland',
    currency: 'ISK',
    share: 5,
    cities: 'Dalvík ytri,Klettavogur',
    names: 'Hvala,Jökla,Hrafna,Norður,Sæ,Eld,Kletta,Lunda',
    trades: 'fiskur, Flutningar, Ferðir, Verktakar, Ull, Bakarí',
    given: 'Þórdís,Björn,Guðrún,Einar,Katla,Jón',
    family: 'Jónsdóttir,Einarsson,Björnsdóttir,Sigurðsson,Ragnarsdóttir',
  },
  {
    country: 'Japan',
    currency: 'JPY',
    share: 2,
    cities: 'Minatohama,Shiokaze',
    names: 'Hoshino,Umikaze,Kaneda,Nami,Asahara,Isoda',
    trades: ' Foods, Machinery, Travel, Trading',
    given: 'Mei,Haruto,Aoi,Ren,Sakura',
    family: 'Hoshino,Kaneda,Asahara,Isoda,Morita',
  },
  {
    country: 'Kuwait',
    currency: 'KWD',
    share: 1,
    cities: 'Al Mirsat',
    names: 'Al Bahr,Dana,Gulf Star,Safina',
    trades: ' Trading, Shipping, Foods',
    given: 'Layla,Yousef,Noura,Khaled',
    family: 'Al Sabahi,Haddad,Al Rashed',
  },
  {
    country: 'Tunisia',
    currency: 'TND',
    share: 2,
    cities: 'Port Sidi Amor,Ras Ennour',
    names: 'Carthago,Jasmin,Sidi Amor,Olivia,Médina',
    trades: ' Huiles, Textile, Voyages, Agrumes',
    given: 'Amel,Slim,Rania,Hatem',
    family: 'Ben Amor,Trabelsi,Gharbi,Mansour',
  },
  {
    country: 'United States',
    currency: 'USD',
    share: 2,
    cities: 'Harbor Point,Pine Landing',
    names: 'Tidewater,Blue Heron,Northstar,Pinecone,Driftwood',
    trades: ' Freight, Lumber, Outfitters, Tours',
    given: 'Dana,Marcus,Priya,Owen,Grace',
    family: 'Whitfield,Okafor,Reyes,Lindgren,Shah',
  },
];
const list = (text: string): readonly string[] => text.split(',');
const known = lands.map((land) => ({
  country: land.country,
  currency: land.currency,
  share: land.share,
  cities: list(land.cities),
  names: list(land.names),
  trades: list(land.trades),
  given: list(land.given),
  family: list(land.family),
}));

const plans: readonly Customer['plan'][] = ['Harbour', 'Freight', 'Freight', 'Island', 'Season'];
const terminals = ['North pier', 'South pier', 'Old harbour'];

/** The same numbers each time, so that a picture and a test see the same rows. Each call gives one from 0 up to `most`. */
export function numbersFrom(seed: number): (most: number) => number {
  let state = seed >>> 0;
  return (most) => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return Math.floor((((value ^ (value >>> 14)) >>> 0) / 4_294_967_296) * most);
  };
}

const twoDigits = (value: number): string => String(value).padStart(2, '0');
const day = 86_400_000;
const firstDay = Date.parse('2008-01-07');
const lastDay = Date.parse('2026-12-24');
const dayOf = (time: number): string => {
  const date = new Date(time);
  return `${date.getUTCFullYear()}-${twoDigits(date.getUTCMonth() + 1)}-${twoDigits(date.getUTCDate())}`;
};

/** Always the same ones, and the first ten are the first of a longer list too. */
export function makeCustomers(count: number): readonly Customer[] {
  const taken = new Set<string>();
  return Array.from({ length: count }, (_, index) => {
    const next = numbersFrom(index * 7919 + 33_003);
    const pick = <Value>(from: readonly Value[]): Value => from[next(from.length)]!;
    let share = next(100);
    const land = known.find((one) => (share -= one.share) < 0) ?? known[0]!;
    const city = pick(land.cities);
    let name = `${pick(land.names)}${pick(land.trades)}`;
    // As in real life: the second one with this name says where it is, and the one after that who runs it.
    if (taken.has(name)) name = `${name} ${city}`;
    if (taken.has(name)) name = `${pick(land.family)} ${name}`;
    for (let number = 2; taken.has(name); number += 1) name = `${name.replace(/ \d+$/, '')} ${number}`;
    taken.add(name);

    const luck = next(100);
    const status = luck < 78 ? 'active' : luck < 89 ? 'late' : luck < 95 ? 'trial' : 'blocked';
    const { currency } = land;
    const digits = 10 ** currencyDigits[currency];
    /** From euros to the currency of the customer. */
    const money = (euros: number): number => Math.round(euros * perEuro[currency] * digits) / digits;
    const plan = pick(plans);
    // A few large customers and many small ones.
    const size = 1 + (next(1000) / 1000) ** 4 * 60 * (plan === 'Freight' ? 2 : 1);
    const crossings = status === 'trial' ? next(4) : Math.round(size * (4 + next(9)));
    const owes = {
      active: [0, 0, 0, 40 + next(1400), 40 + next(900), -(20 + next(200))][next(6)]!,
      late: 300 + next(6000),
      blocked: 2500 + next(9000),
      trial: 0,
    };
    const since = status === 'trial' ? lastDay - next(40) * day : firstDay + next(6700) * day;
    // Whoever is blocked has not sailed for a while.
    const quiet = status === 'blocked' ? 60 + next(200) : next(status === 'late' ? 90 : 45);
    return {
      id: `C-${String(index + 1).padStart(6, '0')}`,
      name,
      contact: `${pick(land.given)} ${pick(land.family)}`,
      city,
      country: land.country,
      status,
      plan,
      currency,
      balance: money(
        (owes[status] * Math.sqrt(size) * (900 + next(200))) / 1000 + (next(100) / 100) * Math.sign(owes[status]),
      ),
      turnover: money(crossings * (180 + next(400)) + next(100) / 100),
      limit: money((1 + Math.round(size / 4) + next(4)) * 2500),
      crossings,
      cancelled: Math.round((crossings * next(12)) / 100),
      vehicles: plan === 'Freight' ? Math.round(size * 3) + next(6) : next(5),
      people: Math.round(size * (4 + next(30))),
      discount: Math.min(25, Math.round(size / 3) + next(4)) / 100,
      since: dayOf(since),
      lastCrossing: dayOf(Math.max(since, lastDay - quiet * day)),
      invoice: `F-${100_000 + next(900_000)}`,
      terminal: pick(terminals),
      route: pick(routes),
      manager: pick(crew),
      score: next(6) === 0 || status === 'trial' ? null : (status === 'active' ? 70 : 45) / 10 + next(31) / 10,
      open: next(10) < (status === 'active' ? 8 : 5) ? 0 : 1 + next(3),
    };
  });
}
