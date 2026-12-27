import { crew as captains, ports, ships as ferries } from './ferries';
import { todayDate } from './tasks';

/** All ships of Veldhaven Ferries, on the same winter day as the other pages. */

export type ShipState = 'berth' | 'broken' | 'dock' | 'late' | 'retired' | 'sea' | 'silent';
export type ShipKind = 'Car ferry' | 'Freighter' | 'Passenger ferry' | 'Tug';

export interface FleetShip {
  id: string;
  name: string;
  kind: ShipKind;
  /** Where the ship and its crew live. */
  home: string;
  state: ShipState;
  /** Minutes. */
  delay: number;
  /** What the bridge or the yard says about it. */
  notice: string;
  /** Nobody knows it when the ship is silent. */
  position: string | null;
  /** Passengers, or tonnes for a freighter. A tug carries nothing. */
  load: { value: number; max: number } | null;
  /** From 0 to 1. */
  fuel: number | null;
  crew: number;
  /** How many people the law wants on board. */
  crewNeeded: number;
  captain: string;
  built: number;
  /** A day such as "2026-03-14". */
  inspected: string;
  /** Euros in December. A ship that is out of service has no costs. */
  cost: number | null;
}

/** Each ship must be inspected once a year. */
export const inspectionDue = '2025-12-26';
export const isDue = ({ inspected, state }: FleetShip): boolean => inspected < inspectionDue && state !== 'retired';
/** Ships that somebody must do something about. */
export const needsHelp = ({ state }: FleetShip): boolean =>
  state === 'broken' || state === 'late' || state === 'silent';

const names =
  'Aalscholver Albatros Alk Ankerplaats Avondster Baken Bernsteen Blauwvoet Boegbeeld Bries Bruinvis Buitengaats ' +
  'Dageraad Deining Drieteen Duinroos Eb Eider Eilandwind Fjordlys Fuut Getij Golfslag Grutto Halcyon Havik Helmgras ' +
  'Horizon IJsvogel Jutter Kaap Kanoet Kiekendief Kluut Kokmeeuw Kompas Koraal Kustlicht Kwikstaart Lepelaar Loods ' +
  'Maalstroom Mantelmeeuw Meridiaan Middernachtzon Morgenrood Nachtwacht Noorderlicht Noordkaap Oesterbank Oostenwind ' +
  'Papegaaiduiker Parelmoer Passaat Pijlstaart Plevier Poolster Regenwulp Rietgors Rotgans Sandvik Scholekster ' +
  'Schuimkop Sleper Springtij Sterns Stormvogel Strandloper Tij Tureluur Veerkracht Visarend Vloed Voorspoed ' +
  'Vuurtoren Wadloper Waterkant Westenwind Wulp Zeearend Zeester Zilvermeeuw Zonnedauw Zuiderkruis';

type Trouble = Partial<Pick<FleetShip, 'crew' | 'delay' | 'inspected' | 'notice'>> & { state: ShipState };

/** What is different from an ordinary day. The four ferries of `ferries.ts` are where Departures says they are. */
const news: Readonly<Record<string, Trouble>> = {
  Bruinvis: { state: 'late', delay: 25, notice: 'Fog at the mouth of the Oosterbaai. The pilot waits outside.' },
  Buitengaats: { state: 'dock', notice: 'New propeller. Back in the water on 11 January.' },
  Deining: { state: 'broken', notice: 'The port engine stopped. Sleper is on its way to bring it in.' },
  Eider: { state: 'late', delay: 10, notice: 'Left late, because a car would not start.' },
  Fuut: { state: 'dock', notice: 'New paint, and a new floor on deck 2.' },
  Halcyon: { state: 'retired', notice: 'Sold to a museum. The tow is on 4 January.' },
  Kokmeeuw: { state: 'late', delay: 50, notice: 'Went back for a passenger who was ill. She is well again.' },
  Meridiaan: { state: 'berth', notice: 'Sails at 23:10 to Sundholm.' },
  Nachtwacht: { state: 'silent', notice: 'No report since 14:20. The harbour calls every ten minutes.' },
  Noorderlicht: { state: 'late', delay: 35, notice: 'Waiting for the train from the south. Coffee is free on deck 5.' },
  Pijlstaart: { state: 'dock', notice: 'Waits for a part that comes from Lisse aan Zee.' },
  Sleper: { state: 'sea', notice: 'On its way to Deining.' },
  Tij: { state: 'berth', notice: 'Boarding for Oosterbaai. Sails at 16:15.' },
  Voorspoed: { state: 'broken', notice: 'The bow door does not close. The crossing waits for a mechanic.' },
  Vuurtoren: { state: 'retired', notice: 'Out of service since 1 December. For sale.' },
  Westenwind: { state: 'late', delay: 15, notice: 'Strong wind from ahead.' },
  Zeester: { state: 'dock', notice: 'The yearly inspection. Ready on 30 December.', inspected: '2025-12-09' },
  Zilvermeeuw: { state: 'berth', notice: 'Stays in the harbour: the northern terminal is closed.' },
};

/** Always the same numbers for the same ship, so that pictures are the same on every run. From 0 to 1. */
function numberOf(name: string, what: string): number {
  let hash = 2_166_136_261;
  for (const letter of `${name} ${what}`) hash = Math.imul(hash ^ letter.codePointAt(0)!, 16_777_619);
  // Names that differ in one letter get other numbers too.
  hash = Math.imul(hash ^ (hash >>> 15), 2_246_822_507);
  return ((hash ^ (hash >>> 13)) >>> 0) / 4_294_967_296;
}
const pick = <Value>(name: string, what: string, from: readonly Value[]): Value =>
  from[Math.floor(numberOf(name, what) * from.length)]!;
const between = (name: string, what: string, least: number, most: number): number =>
  Math.round(least + numberOf(name, what) * (most - least));

const kinds: readonly ShipKind[] = ['Car ferry', 'Passenger ferry', 'Car ferry', 'Freighter', 'Passenger ferry', 'Tug'];
const sizes: Record<ShipKind, readonly [least: number, most: number, crew: number]> = {
  'Car ferry': [240, 1100, 38],
  Freighter: [400, 3200, 14],
  'Passenger ferry': [80, 640, 16],
  Tug: [0, 0, 6],
};

function make(name: string): FleetShip {
  const known = ferries.find((ferry) => ferry.name === name);
  let kind: ShipKind = name === 'Sleper' ? 'Tug' : pick(name, 'kind', kinds);
  if (known) kind = known.cars > 0 ? 'Car ferry' : 'Passenger ferry';
  const [least, most, people] = sizes[kind];
  const max = known?.passengers ?? between(name, 'max', least / 10, most / 10) * 10;
  const { state, ...extra } = news[name] ?? { state: numberOf(name, 'state') < 0.58 ? 'sea' : 'berth' };
  const home = known ? 'Veldhaven' : pick(name, 'home', ports);
  const near = known ? 'Veldhaven' : pick(name, 'near', ports);
  const works = state !== 'dock' && state !== 'retired';
  const crewNeeded = Math.max(4, Math.round((people * (0.6 + numberOf(name, 'crew') * 0.8)) / 2) * 2);
  let position: string | null = `${near}, berth ${between(name, 'berth', 1, 4)}`;
  if (known) position = `Veldhaven, berth ${{ Tij: 2, Zilvermeeuw: 1 }[name] ?? 4}`;
  else if (state === 'silent') position = null;
  else if (state === 'dock') position = `${home}, dry dock`;
  else if (state === 'sea' || state === 'late' || name === 'Deining') {
    position = `${between(name, 'miles', 2, 38)} miles off ${near}`;
  }
  const day = new Date(Date.parse(todayDate) - between(name, 'inspected', 6, 380) * 86_400_000);
  const part = state === 'berth' ? numberOf(name, 'load') * 0.5 : 0.25 + numberOf(name, 'load') * 0.75;
  // What Departures says about the next crossing of these four.
  const booked = { Meridiaan: 214, Noorderlicht: 512, Tij: 288, Zilvermeeuw: 131 }[name];
  return {
    id: name.toLowerCase(),
    name,
    kind,
    home,
    state,
    delay: 0,
    notice: '',
    position,
    load: works && kind !== 'Tug' ? { value: booked ?? Math.round(part * max), max } : null,
    fuel: state === 'silent' ? null : between(name, 'fuel', 9, 100) / 100,
    crew: works ? crewNeeded + between(name, 'extra', 0, 4) : between(name, 'yard', 0, 3),
    crewNeeded,
    captain: pick(name, 'captain', captains),
    built: between(name, 'built', 1978, 2025),
    inspected: day.toISOString().slice(0, 10),
    cost: state === 'retired' ? null : between(name, 'cost', people * 900, people * 5200),
    ...extra,
  };
}

export const fleet: readonly FleetShip[] = names.split(' ').map(make);
