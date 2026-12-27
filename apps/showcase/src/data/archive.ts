import { crew } from './ferries';
import { fleet } from './fleet';
import { pause } from './pause';
import { plainWords } from './plain-words';
import { alts, stories } from './stories';

/**
 * Every crossing that somebody wrote down since 1954, and the stories of the blog: 5,000 things to search. All invented,
 * and the same on every run.
 */

export interface Find {
  id: string;
  type: 'Crossing' | 'Story';
  title: string;
  /** One line about it. */
  lead: string;
  /** A day such as "1987-03-14". */
  day: string;
  /** `null` for a story, as all that only a crossing has. */
  ship: string | null;
  to: string | null;
  captain: string | null;
  weather: string | null;
  outcome: string | null;
  time: string | null;
  people: number | null;
  /** Minutes. Below zero for a ship that came early. */
  delay: number | null;
  picture: string | null;
  alt: string;
}

/** A number from 0 to 1 that is always the same for the same words. */
function chance(text: string): number {
  let hash = 2166136261;
  for (const letter of text) hash = Math.imul(hash ^ letter.codePointAt(0)!, 16777619);
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
  hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
  return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32;
}
const numberOf = (seed: string, from: number, to: number): number => from + Math.floor(chance(seed) * (to - from + 1));
const pick = <Item>(seed: string, items: readonly Item[]): Item => items[numberOf(seed, 0, items.length - 1)]!;

const first =
  'Noord Zuid Oost West Zee Wad Duin Storm Maan Zonne Winter Zomer Zilver Goud Blauw Wit Eiland Haven Schelp Wolken';
const last = 'ster licht wind kruis vaarder poort zand stroom gans roos lied brug';
/** The 84 ships of today, and those that were here before them. */
export const shipNames: readonly string[] = [
  ...new Set([
    ...fleet.map(({ name }) => name),
    ...first.split(' ').flatMap((one) => last.split(' ').map((other) => one + other)),
  ]),
]
  .slice(0, 300)
  .toSorted((a, b) => a.localeCompare(b, 'nl'));

export const harbours = ['Kråkvik', 'Lisse aan Zee', 'Oosterbaai', 'Skarholm', 'Sundholm'] as const;
export const seasons = ['Winter', 'Spring', 'Summer', 'Autumn'] as const;
export const weathers = ['Calm', 'Wind', 'Rain', 'Fog', 'Storm', 'Ice'] as const;
export const outcomes = ['On time', 'Early', 'Late', 'Turned back', 'Cancelled'] as const;
export const decades = ['2020s', '2010s', '2000s', '1990s', '1980s', '1970s', '1960s', '1950s'] as const;
export const captains: readonly string[] = [
  ...crew,
  ...'Aukje Zeldenrust,Bente Halvorsen,Carel Vuurpijl,Dirkje Postma,Eskil Rønning,Fenna Kuiper,Gerrit Boswijk,Hanne Lunde'.split(
    ',',
  ),
  ...'Imke Terpstra,Jelle Hartog,Klaas Wiersma,Liv Skoglund,Marit Dekkers,Nils Aasen,Okke Brandsma,Pieternel Visser'.split(
    ',',
  ),
  ...'Rinske Molenaar,Sjoerd Bakker,Trijntje Haan,Wiebe Oostra'.split(','),
];

const seasonOf = (day: string): string => seasons[Math.floor((Number(day.slice(5, 7)) % 12) / 3)]!;
const decadeOf = (day: string): string => `${day.slice(0, 3)}0s`;

/** What makes a day in this season. The first ones are the usual ones. */
const usual: Readonly<Record<string, readonly string[]>> = {
  Winter: ['Wind', 'Wind', 'Storm', 'Rain', 'Calm', 'Ice', 'Fog'],
  Spring: ['Calm', 'Wind', 'Rain', 'Calm', 'Fog'],
  Summer: ['Calm', 'Calm', 'Calm', 'Wind', 'Rain'],
  Autumn: ['Wind', 'Rain', 'Fog', 'Storm', 'Calm'],
};
const endings: Readonly<Record<string, readonly string[]>> = {
  Calm: ['On time', 'On time', 'On time', 'Early', 'Late'],
  Wind: ['On time', 'On time', 'Late', 'Late', 'Early'],
  Rain: ['On time', 'On time', 'Late'],
  Fog: ['Late', 'Late', 'On time', 'Turned back', 'Cancelled'],
  Storm: ['Cancelled', 'Late', 'Turned back', 'Late', 'Cancelled', 'On time'],
  Ice: ['Late', 'Late', 'Cancelled', 'On time'],
};
const remarks: Readonly<Record<string, readonly string[]>> = {
  Calm: [
    'The sea was as flat as a plate',
    'Sun all the way',
    'Porpoises off the bow for a mile',
    'Nothing to write down',
  ],
  Wind: ['Force 6 from the west', 'A deck chair went overboard', 'Force 7, and soup in the saloon'],
  Rain: ['Rain from quay to quay', 'Everybody stayed inside', 'The school class sang the whole way'],
  Fog: ['The horn every two minutes', 'The pier came out of nothing', 'Half speed after the second buoy'],
  Storm: ['Force 10 at the harbour mouth', 'Waves over the car deck', 'The cook tied down the pans'],
  Ice: ['The tug went ahead to break the ice', 'Ice up to the harbour light', 'Steam on the water at sunrise'],
};
/** What people take a picture of in this weather. */
const drawings: Readonly<Record<string, readonly (keyof typeof alts)[]>> = {
  Calm: ['ferry', 'harbour', 'bridge', 'chart', 'propeller'],
  Wind: ['gull', 'bollard', 'lighthouse', 'crane'],
  Rain: ['coffee', 'bollard', 'train', 'horn'],
  Fog: ['fog', 'horn', 'lighthouse', 'coffee'],
  Storm: ['storm', 'lighthouse', 'night', 'coffee'],
  Ice: ['ice', 'night', 'propeller'],
};

const facts = { 'Turned back': 'turned back', Cancelled: 'did not sail', 'On time': 'on time' } as const;
function factOf(outcome: string, delay: number): string {
  if (outcome === 'Late') return `${delay} minutes late`;
  if (outcome === 'Early') return `${-delay} minutes early`;
  return facts[outcome as keyof typeof facts];
}

const two = (value: number): string => String(value).padStart(2, '0');

function crossing(index: number): Find {
  const seed = `crossing ${index}`;
  // More of them in the years that people still remember.
  const year = 1954 + Math.floor(72.9 * Math.sqrt(chance(`${seed} year`)));
  const day = `${year}-${two(numberOf(`${seed} month`, 1, year === 2026 ? 11 : 12))}-${two(numberOf(`${seed} day`, 1, 28))}`;
  const time = `${two(numberOf(`${seed} hour`, 6, 22))}:${two(5 * numberOf(`${seed} minute`, 0, 11))}`;
  const to = pick(`${seed} to`, harbours);
  const ship = pick(`${seed} ship`, shipNames);
  const weather = pick(`${seed} weather`, usual[seasonOf(day)]!);
  const outcome = pick(`${seed} outcome`, endings[weather]!);
  const delays: Record<string, number> = {
    Late: numberOf(`${seed} delay`, 6, weather === 'Calm' ? 40 : 190),
    Early: -numberOf(`${seed} delay`, 2, 19),
  };
  const delay = delays[outcome] ?? 0;
  const picture = pick(`${seed} drawing`, drawings[weather]!);
  // Nobody took one of these.
  const hasPicture = chance(`${seed} picture`) > 0.04;
  return {
    id: `c${index}`,
    type: 'Crossing',
    title: `${ship} to ${to}, ${time}`,
    lead: `${pick(`${seed} remark`, remarks[weather]!)}, ${factOf(outcome, delay)}.`,
    day,
    ship,
    to,
    captain: pick(`${seed} captain`, captains),
    weather,
    outcome,
    time,
    people: outcome === 'Cancelled' ? 0 : numberOf(`${seed} people`, 12, 640),
    delay,
    picture: hasPicture ? picture : null,
    alt: hasPicture ? alts[picture] : '',
  };
}

const total = 5000;
export const archive: readonly Find[] = [
  ...stories.map(({ id, title, lead, day, picture, alt }): Find => ({
    id,
    type: 'Story',
    title,
    lead,
    day,
    ship: null,
    to: null,
    captain: null,
    weather: null,
    outcome: null,
    time: null,
    people: null,
    delay: null,
    picture,
    alt,
  })),
  ...Array.from({ length: total - stories.length }, (_, index) => crossing(index + 1)),
];

export interface Facet {
  id: string;
  label: string;
  values: readonly string[];
  of: (find: Find) => string | null;
}

/** The first one is what people ask first. */
export const facets: readonly Facet[] = [
  { id: 'type', label: 'Kind', values: ['Crossing', 'Story'], of: ({ type }) => type },
  { id: 'ship', label: 'Ship', values: shipNames, of: ({ ship }) => ship },
  { id: 'to', label: 'Destination', values: harbours, of: ({ to }) => to },
  { id: 'outcome', label: 'How it went', values: outcomes, of: ({ outcome }) => outcome },
  { id: 'weather', label: 'Weather', values: weathers, of: ({ weather }) => weather },
  { id: 'season', label: 'Season', values: seasons, of: ({ day }) => seasonOf(day) },
  { id: 'year', label: 'Years', values: decades, of: ({ day }) => decadeOf(day) },
  { id: 'captain', label: 'Captain', values: captains, of: ({ captain }) => captain },
];

export const orders = [
  { value: 'match', label: 'Best match' },
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'late', label: 'Latest arrival' },
  { value: 'people', label: 'Most people' },
] as const;
export type Order = (typeof orders)[number]['value'];

export interface Question {
  words: string;
  /** The values that are on, by the id of the facet. */
  chosen: Readonly<Record<string, readonly string[]>>;
  order: Order;
}

export interface Suggestion {
  label: string;
  count: number;
  change: Pick<Question, 'chosen' | 'words'>;
}

export interface Answer {
  question: Question;
  finds: readonly Find[];
  /** How many there would be of each value, with all other filters as they are. */
  counts: Readonly<Record<string, ReadonlyMap<string, number>>>;
  /** When nothing was found: questions that do have an answer. */
  suggestions: readonly Suggestion[];
}

const longDay = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
interface Entry {
  find: Find;
  title: string;
  text: string;
  values: readonly (string | null)[];
}
let entries: readonly Entry[] | undefined;
const readEntries = (): readonly Entry[] =>
  (entries ??= archive.map((find) => {
    const title = plainWords(find.title);
    const { lead, captain, weather, day } = find;
    return {
      find,
      title,
      text: plainWords([title, lead, captain, weather, longDay.format(new Date(day))].join(' ')),
      values: facets.map(({ of }) => of(find)),
    };
  }));

const newest = (a: Find, b: Find): number => b.day.localeCompare(a.day);
const compare: Readonly<Record<Exclude<Order, 'match'>, (a: Find, b: Find) => number>> = {
  newest,
  oldest: (a, b) => newest(b, a),
  late: (a, b) => (b.delay ?? -Infinity) - (a.delay ?? -Infinity) || newest(a, b),
  people: (a, b) => (b.people ?? -1) - (a.people ?? -1) || newest(a, b),
};

const partsOf = (words: string): string[] => plainWords(words).split(/\s+/).filter(Boolean);

function search({ words, chosen, order }: Question): Pick<Answer, 'counts' | 'finds'> {
  const parts = partsOf(words);
  const filters = facets.map(({ id }) => new Set(chosen[id]));
  const counts = facets.map(() => new Map<string, number>());
  const found: Entry[] = [];
  for (const entry of readEntries()) {
    if (!parts.every((part) => entry.text.includes(part))) continue;
    const misses = filters.flatMap((filter, index) =>
      filter.size === 0 || filter.has(entry.values[index] ?? '') ? [] : [index],
    );
    if (misses.length === 0) found.push(entry);
    if (misses.length > 1) continue;
    for (const [index, value] of entry.values.entries()) {
      // With one miss it only counts for that filter: that is what people get when they add its value.
      if (value === null || (misses.length === 1 && misses[0] !== index)) continue;
      counts[index]!.set(value, (counts[index]!.get(value) ?? 0) + 1);
    }
  }
  const inTitle = ({ title }: Entry): number => (parts.every((part) => title.includes(part)) ? 1 : 0);
  const sorted =
    order === 'match'
      ? found.toSorted((a, b) => inTitle(b) - inTitle(a) || newest(a.find, b.find))
      : found.toSorted((a, b) => compare[order](a.find, b.find));
  return {
    finds: sorted.map(({ find }) => find),
    counts: Object.fromEntries(facets.map(({ id }, index) => [id, counts[index]!])),
  };
}

/** How many letters people have to change to make one word of the other. */
function distance(from: string, to: string): number {
  let row = Array.from({ length: to.length + 1 }, (_, index) => index);
  for (const [index, letter] of from.split('').entries()) {
    const next = [index + 1];
    for (let place = 1; place <= to.length; place += 1) {
      next.push(Math.min(next[place - 1]! + 1, row[place]! + 1, row[place - 1]! + (letter === to[place - 1] ? 0 : 1)));
    }
    row = next;
  }
  return row[to.length]!;
}

/** The names that people type wrong. */
const known = [...harbours, ...shipNames, ...weathers, ...captains.flatMap((name) => name.split(' '))];
function correct(words: string): string {
  return partsOf(words)
    .map((part) => {
      if (readEntries().some(({ text }) => text.includes(part))) return part;
      const [best] = known
        .map((name) => ({ name, far: distance(part, plainWords(name)) }))
        .toSorted((a, b) => a.far - b.far);
      return best && best.far <= Math.max(1, part.length / 3) ? best.name : part;
    })
    .join(' ');
}

function suggest({ words, chosen, order }: Question): Suggestion[] {
  const better = correct(words);
  const hasWords = better !== '';
  const hasFilters = Object.keys(chosen).length > 0;
  const trials: (Omit<Suggestion, 'count'> & { fits: boolean })[] = [
    { label: `Search for “${better}”`, change: { words: better, chosen }, fits: hasWords },
    {
      label: `Search for “${better}” without filters`,
      change: { words: better, chosen: {} },
      fits: hasWords && hasFilters,
    },
    { label: 'Keep the filters, without the words', change: { words: '', chosen }, fits: hasWords && hasFilters },
    { label: 'Show the whole archive', change: { words: '', chosen: {} }, fits: true },
  ];
  return trials
    .filter(({ fits }) => fits)
    .flatMap(({ label, change }) => {
      const count = search({ ...change, order }).finds.length;
      return count > 0 ? [{ label, change, count }] : [];
    })
    .slice(0, 2);
}

/** Asks the archive, as if it were a server far away. */
export async function askArchive(question: Question, milliseconds: number): Promise<Answer> {
  await pause(milliseconds);
  const { finds, counts } = search(question);
  return { question, finds, counts, suggestions: finds.length === 0 ? suggest(question) : [] };
}
