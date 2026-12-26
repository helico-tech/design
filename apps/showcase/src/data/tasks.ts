import type { Repeat, Task } from '../todo/outline';

/** Ines plans the winter: the Zilvermeeuw goes into dry dock, the Meridiaan gets a new certificate. */

/** The day of the ferries, and of every page. */
export const todayDate = '2026-12-26';

export interface TaskList {
  id: string;
  name: string;
}

export const taskLists: readonly TaskList[] = [
  { id: 'inbox', name: 'Inbox' },
  { id: 'dry-dock', name: 'Dry dock' },
  { id: 'survey', name: 'Safety survey' },
  { id: 'crew', name: 'Crew' },
  { id: 'orders', name: 'Orders' },
  { id: 'krakvik', name: 'Kråkvik' },
  { id: 'open-day', name: 'Open day' },
  { id: 'summer', name: 'Summer 2027' },
];

interface Extra {
  due?: string;
  done?: true;
  important?: true;
  repeat?: Repeat;
  notes?: string;
}

type Line = readonly [title: string, extra?: Extra];
/** The number of dashes before a title is its level. */
function make(list: string, lines: readonly Line[]): Task[] {
  return lines.map(([text, extra], index) => {
    const [, dashes = '', title = ''] = /^(-*) ?(.*)$/u.exec(text) ?? [];
    return {
      id: `${list}-${index + 1}`,
      list,
      title,
      level: dashes.length,
      done: extra?.done ?? false,
      important: extra?.important ?? false,
      due: extra?.due ?? '',
      repeat: extra?.repeat ?? 'never',
      notes: extra?.notes ?? '',
    };
  });
}

const inbox = make('inbox', [
  ['Call the harbour master of Kråkvik about the storm damage', { due: '2026-12-26', important: true }],
  ['Send the captains the timetable for New Year’s Eve', { due: '2026-12-27' }],
  ['Pay the pilot of 12 December', { due: '2026-12-18' }],
  ['Ask why the lift on Meridiaan stops at deck 3', { due: '2026-12-28' }],
  [
    'Answer the school that wants to visit the bridge of Noorderlicht with 34 children, two teachers, a wheelchair and a dog that is trained to stay calm on ships, if possible in the week before Easter',
    { due: '2027-01-08', notes: 'They wrote twice. The dog is no problem on deck 5.' },
  ],
  ['Water the plants in the waiting room', { due: '2026-12-26', repeat: 'weekly' }],
  ['Give Yuki the key of the archive'],
  ['Look for the lost umbrella of seat 14F'],
  ['Thank the baker for the coffee of last night', { done: true }],
]);

const dryDock = make('dry-dock', [
  ['Before the dock', { due: '2027-02-12' }],
  ['- Reserve dock 2 in Sundholm', { done: true, due: '2026-11-30' }],
  ['- Agree on the price of the yard', { done: true, due: '2026-12-04' }],
  ['- Send the yard the drawings of the hull', { due: '2026-12-22', important: true }],
  ['-- Side view', { done: true }],
  ['-- Bow door', { done: true }],
  ['-- Shafts and rudders'],
  ['- Insurance for the time out of the water', { due: '2027-01-11' }],
  ['- Tell the crew where they work in March', { due: '2027-01-15' }],
  ['- Rent a ship for the line to Kråkvik', { due: '2027-01-18', important: true }],
  ['-- Ask for the Havørn first', { due: '2026-12-29' }],
  ['-- Check that its ramp fits berth 1'],
  ['-- Contract to the lawyer'],
  ['- Empty the fuel tanks', { due: '2027-03-01' }],
  ['- Take the art from the salon to the museum store', { due: '2027-02-26' }],
  ['In the dock', { due: '2027-03-02' }],
  ['- Hull', { due: '2027-03-05' }],
  ['-- Wash with high pressure', { due: '2027-03-02' }],
  ['-- Measure the plates in 240 places', { due: '2027-03-03' }],
  ['-- Two coats of Seegrundbeschichtungsspezialfarbe', { due: '2027-03-05' }],
  ['- Bow door', { due: '2027-03-09' }],
  ['-- New rubber'],
  ['-- Test with water from outside'],
  ['- Propellers off, polished and balanced', { due: '2027-03-08' }],
  ['- Renew the seals of both shafts', { due: '2027-03-10' }],
  ['- Clean the sea chests'],
  ['- Survey by the classification society', { due: '2027-03-11', important: true }],
  ['After the dock', { due: '2027-03-15' }],
  ['- Trial trip to the Lisse buoy', { due: '2027-03-15' }],
  ['- Compass adjusted by Mrs Þórdís Jónsdóttir', { due: '2027-03-15' }],
  ['- New photos for the website'],
  ['- First crossing with passengers', { due: '2027-03-19' }],
  ['Pay the last part of the bill after 30 days', { due: '2027-04-14' }],
]);

const decks = ['Deck 1', 'Deck 2', 'Deck 3', 'Deck 4', 'Deck 5', 'Deck 6', 'Bridge', 'Engine room'];
const checks = [
  'Lamps of the escape route',
  'Fire doors close by themselves',
  'Smoke detectors answer',
  'Extinguishers are in date',
  'Life jackets are counted',
  'Signs can be read in the dark',
  'Alarm can be heard everywhere',
  'Hoses and couplings',
  'First-aid box is full',
  'Telephone to the bridge',
];
/** 88 tasks: one for each place, with ten below it. The first places are done. */
const survey = make(
  'survey',
  decks.flatMap((deck, place): Line[] => {
    const due = place < 3 ? '2026-12-23' : `2027-01-${String(4 + place).padStart(2, '0')}`;
    const isDone = (check: number): Extra => (place < 2 || (place === 2 && check < 6) ? { due, done: true } : { due });
    const first: Line = [deck, place < 2 ? { due, done: true } : { due }];
    return [first].concat(checks.map((check, index): Line => [`- ${check}`, isDone(index)]));
  }),
);

const crew = make('crew', [
  ['Papers that end this winter', { due: '2027-01-29' }],
  ['- Tomasz Wilk, first aid', { due: '2027-01-12' }],
  ['- Sofie Lindqvist-Børgesen, radio', { due: '2027-01-20' }],
  ['- Yuki Hoshino, eyes', { due: '2026-12-21', important: true }],
  ['- ليلى حداد، شهادة القيادة', { due: '2027-01-26' }],
  ['Roster for January', { due: '2026-12-29', important: true }],
  ['- Two cooks for the long crossing'],
  ['- Somebody who speaks Norwegian on the late boat'],
  ['- Nobody works more than six nights in a row'],
  ['Talk with every captain about the new timetable', { due: '2027-01-22' }],
  ['- Amara Nwosu', { done: true }],
  ['- Bram Oosterling'],
  ['- Sofie Lindqvist-Børgesen'],
  ['- Tomasz Wilk'],
  [
    'Fire drill',
    { due: '2027-01-04', repeat: 'monthly', notes: 'Without a warning. Time from alarm to boats: under 12 minutes.' },
  ],
  ['Order winter coats in sizes that people really have'],
  ['Write the speech for the farewell of engineer Van den Berg-Achterhuis', { due: '2027-01-30' }],
]);

const orders = make('orders', [
  ['Deck paint, grey, 400 litres', { due: '2027-01-05' }],
  [
    'Brake pads for the ramp of berth 4',
    { due: '2026-12-24', important: true, notes: 'Part 7714-B. The yard has two left.' },
  ],
  ['12 life jackets for children', { due: '2027-01-14' }],
  ['Coffee, dark, 60 kg', { due: '2026-12-28', repeat: 'weekly' }],
  ['Paper for the ticket printers', { due: '2027-01-02' }],
  ['Filters', { due: '2027-01-06' }],
  ['- Oil, main engine, 4'],
  ['- Oil, generator, 6'],
  ['- Air, engine room, 12'],
  ['- Water, galley, 2'],
  ['Radar magnetron for Noorderlicht', { due: '2027-02-01' }],
  ['New flags: the ones of Zilvermeeuw are more string than flag'],
  ['Salt for the quay, two pallets', { done: true }],
  ['Windscreen wipers for the bridge', { done: true }],
]);

const krakvik = make('krakvik', [
  ['Bygge ny gangvei til terminalen', { due: '2027-02-08' }],
  ['- Få tre tilbud', { due: '2027-01-13' }],
  ['- Søke om tillatelse fra kommunen', { due: '2027-01-20' }],
  ['Skifte ut lampene på kaia', { due: '2027-01-09', important: true }],
  ['Den Fahrkartenautomaten auf Norwegisch umstellen', { due: '2026-12-30' }],
  ['Ny avtale om snømåking', { due: '2026-12-27' }],
  ['Fender på østsiden: finn ut hvem som traff den'],
  ['Kaffemaskinen virker igjen', { done: true }],
]);

const openDay = make(
  'open-day',
  [
    'Ask the fire brigade for a rescue show',
    'Print 2,000 programmes',
    'Find someone who can play the accordion',
    '- Not Bram',
    'Rent 40 benches',
    'Permit for the food stalls',
    'Clean the engine room until it shines',
    'Thank the 23 volunteers',
  ].map((title): Line => [title, { done: true, due: '2026-09-12' }]),
);

export const initialTasks: readonly Task[] = [
  ...inbox,
  ...dryDock,
  ...survey,
  ...crew,
  ...orders,
  ...krakvik,
  ...openDay,
];

const closeDay = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const farDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const month = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dateOf = (day: string): Date => new Date(`${day}T00:00:00Z`);
const daysFromToday = (day: string): number => (dateOf(day).getTime() - dateOf(todayDate).getTime()) / 86_400_000;

/** `Today`, `Tomorrow`, `Mon 28 Dec`, and `15 Jan` when it is more than a week away. */
export function dayName(day: string): string {
  const names: Record<number, string> = { [-1]: 'Yesterday', 0: 'Today', 1: 'Tomorrow' };
  const days = daysFromToday(day);
  return names[days] ?? (Math.abs(days) > 7 ? farDay : closeDay).format(dateOf(day)).replace(',', '');
}

export const isLate = ({ due, done }: Task): boolean => !done && due !== '' && due < todayDate;

/** `4 days late`. */
export function lateness({ due }: Task): string {
  const days = -daysFromToday(due);
  return `${days} ${days === 1 ? 'day' : 'days'} late`;
}

/** The heading of a day in a plan: single days close by, whole months later on. */
export function periodName(day: string): string {
  if (day < todayDate) return 'Late';
  const days = daysFromToday(day);
  if (days < 2) return dayName(day);
  if (days < 7) return 'In the next days';
  return month.format(dateOf(day));
}
