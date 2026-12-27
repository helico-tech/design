import { numbersFrom } from './customers';

/** The mail of the harbour office, invented: 40 mailboxes and 50,000 messages of five years, made when the page opens. */

export interface Mailbox {
  id: string;
  name: string;
  /** Only folders have it. More can always go in. */
  children?: readonly Mailbox[];
}

export interface Message {
  id: string;
  /** The mailbox that it is in. */
  box: string;
  from: string;
  address: string;
  subject: string;
  /** How it begins. The rest comes with `restOf`. */
  start: string;
  time: number;
  unread: boolean;
  flagged: boolean;
}

/** These are always there, in this order. "Flagged" and "All mail" show messages that are in others. */
export const fixedBoxes: readonly Mailbox[] = [
  { id: 'inbox', name: 'Inbox' },
  { id: 'flagged', name: 'Flagged' },
  { id: 'archive', name: 'Archive' },
  { id: 'junk', name: 'Junk' },
  { id: 'bin', name: 'Bin' },
  { id: 'all', name: 'All mail' },
];

const folder = (name: string, inside: string): Mailbox => ({
  id: idOf(name),
  name,
  children: inside.split(', ').map((one) => ({ id: idOf(one), name: one, children: [] })),
});
function idOf(name: string): string {
  return name.toLowerCase().replaceAll('å', 'a').replaceAll(' ', '-');
}

export const folders: readonly Mailbox[] = [
  folder('Harbours', 'Veldhaven, Sundholm, Oosterbaai, Kråkvik, Lisse aan Zee'),
  folder('Ships', 'Meridiaan, Noorderlicht, Tij, Zilvermeeuw'),
  folder('Crossings', 'Delays, Cancellations, Timetable 2027'),
  folder('Passengers', 'Bookings, Complaints, Refunds, Lost and found, Schools and groups'),
  folder('Suppliers', 'Fuel, Catering, Dockyard, Cleaning'),
  folder('Crew', 'Roster, Sick notes, Training'),
  folder('Authorities', 'Coastguard, Customs, Inspection'),
];

interface Facts {
  ship: string;
  /** Of the ship too. */
  shipBox: string;
  port: string;
  portBox: string;
  time: string;
  berth: number;
  /** From 2 to 60. */
  count: number;
  day: string;
}
interface Kind {
  box: string | ((facts: Facts) => string);
  /** `Name <address before the @>`. The company stands after a comma. Without one it is somebody of our own. */
  from: readonly string[];
  subject: (facts: Facts) => string;
  lines: (facts: Facts) => readonly [string, ...string[]];
}

const passengers = [
  'Marijke Visser',
  'Olav Brekke',
  'Hanna Sørlie',
  'Ruben Castellanos',
  'Aylin Demir',
  'Peter Schoonhoven',
  'Emma Lund',
  'Youssef Amrani',
  'Greta Holmqvist',
  'Thomas Achterhuis',
];

const kinds: readonly Kind[] = [
  {
    box: ({ shipBox }) => shipBox,
    from: ['Bridge of the ship'],
    subject: ({ ship, port }) => `${ship}: report of the crossing to ${port}`,
    lines: ({ port, time, count, berth }) => [
      `Left on time and arrived in ${port} at ${time}. ${count * 9} passengers and ${count} cars on board, nobody hurt.`,
      `Wind south-west 6, waves of 2 metres after the lighthouse. We used the stabilisers for an hour. The ramp of berth ${berth} is slippery again: please ask for salt before the next arrival.`,
      'The log is in the system. We need 40 litres of hydraulic oil before the weekend.',
    ],
  },
  {
    box: 'delays',
    from: ['Bram Oosterling', 'Sofie Lindqvist-Børgesen', 'Tomasz Wilk'],
    subject: ({ ship, time, count }) => `${ship} of ${time} leaves ${count} minutes late`,
    lines: ({ ship, port, count, berth }) => [
      `The train from the south is late, and ${count} people for ${port} are on it. ${ship} waits for them at berth ${berth}.`,
      'I told the terminal and the captain. The screens show the new time, and coffee is free on deck 5. Please tell the harbour on the other side, because they planned the tug for the old time.',
    ],
  },
  {
    box: 'cancellations',
    from: ['Ines Achterberg', 'Bram Oosterling'],
    subject: ({ port, day }) => `No crossing to ${port} on ${day}`,
    lines: ({ port, day, count }) => [
      `The storm closes the harbour of ${port} on ${day}. We cancel both crossings and book ${count * 7} passengers on the next day.`,
      'Everybody with a phone number gets a message now. Lorries with food go first when the harbour opens. Hotel rooms are only for people who cannot go home.',
    ],
  },
  {
    box: 'bookings',
    from: passengers,
    subject: ({ port, count }) => `Booking for ${port}: can we be ${(count % 6) + 2} people in place of 2?`,
    lines: ({ port, day, time }) => [
      `We booked the crossing of ${time} to ${port} on ${day} for two people and a car. Now my sister comes too, with her family.`,
      'Can you add them to the same booking, and do we still fit in one cabin? We are happy to pay by card. If there is no room we would take the crossing after this one.',
    ],
  },
  {
    box: 'complaints',
    from: passengers,
    subject: ({ ship }) => `The restaurant on ${ship} was closed`,
    lines: ({ port, count, time }) => [
      `On the crossing of ${time} to ${port} the restaurant did not open, and the machine with sandwiches was empty after ${count} minutes.`,
      'We had two small children with us and nobody told us before we left. I know that people get ill, but one line in the message of that morning would have helped. I would like to hear what you do about it.',
    ],
  },
  {
    box: 'refunds',
    from: passengers,
    subject: ({ port, day }) => `Money back for ${port}, ${day}`,
    lines: ({ port, day, count }) => [
      `You cancelled our crossing to ${port} on ${day}, and I still wait for the ${count * 4}.50 euro that we paid.`,
      'The form on the website says that it takes seven days. It is now three weeks. Can you look at it, or tell me who I can call?',
    ],
  },
  {
    box: 'lost-and-found',
    from: passengers,
    subject: ({ ship }) => `Left on ${ship}: a blue backpack`,
    lines: ({ port, time, count }) => [
      `I left my backpack on the crossing of ${time} to ${port}, near seat ${count}C. It is dark blue and has a red ribbon on it.`,
      'The books in it are from the library, so I hope that somebody has found it. I can come to the terminal every evening after six.',
    ],
  },
  {
    box: 'schools-and-groups',
    from: ['De Vuurtoren primary school <office', 'Kråkvik music school <post', 'Rowing club Schelp <board'],
    subject: ({ count, port }) => `${count + 12} children to ${port}`,
    lines: ({ port, count, day }) => [
      `Our group 7 goes to ${port} on ${day}, with ${count + 12} children, four teachers and one wheelchair.`,
      'Is there a place on deck 5 where we can sit together? And may the children see the bridge, in small groups? They made drawings for the captain.',
    ],
  },
  {
    box: 'fuel',
    from: ['Oostzee Bunkers <planning', 'Oostzee Bunkers <invoices'],
    subject: ({ ship, count }) => `${count * 2} tonnes for ${ship}`,
    lines: ({ ship, berth, time, count, day }) => [
      `The barge is at berth ${berth} on ${day} at ${time}, with ${count * 2} tonnes for ${ship}. It takes about 90 minutes.`,
      'We need somebody of the engine room who signs, before and after. The price is the one of Monday. No other work with fire on the quay while the hose is on.',
    ],
  },
  {
    box: 'catering',
    from: ['Bakkerij Zoutkorrel <bestellingen', 'Koffiebranderij Kade 9 <hello'],
    subject: ({ day }) => `Your order for ${day}`,
    lines: ({ count, time, berth }) => [
      `We bring ${count * 10} rolls, ${count * 3} litres of soup and 12 boxes of fruit to berth ${berth} at ${time}.`,
      'The cheese of last week is sold out, so you get the older one for the same price. Please give the empty crates to the driver: we miss 31 of them.',
    ],
  },
  {
    box: 'dockyard',
    from: ['Yard of Sundholm <projects', 'Scheepswerf De Helling <planning'],
    subject: ({ ship }) => `${ship} in dock 2: what we found`,
    lines: ({ ship, count, day }) => [
      `${ship} is out of the water. The hull is in good order, but ${count} anodes and the rubber of the bow door must be new.`,
      `This adds two days. If you agree before ${day}, the parts are here on time and the first trip stays as it was. Photos and the price are in the project folder.`,
    ],
  },
  {
    box: 'cleaning',
    from: ['Glans en Zoon <service'],
    subject: ({ ship }) => `${ship}: the carpet of deck 5`,
    lines: ({ day, time }) => [
      `We can clean the carpet of deck 5 in the night of ${day}. It is dry before ${time}, if the heating stays on.`,
      'The stain near the bar is paint and will not go away. We advise a new piece of about four square metres.',
    ],
  },
  {
    box: 'roster',
    from: ['Yuki Hoshino', 'Amara Nwosu', 'ليلى حداد'],
    subject: ({ day }) => `Can somebody take my shift of ${day}?`,
    lines: ({ day, ship, time }) => [
      `My daughter plays in the school orchestra on ${day}, and I am on ${ship} from ${time}.`,
      'I can work the Sunday after it in return, or two evenings. Bram said that he might, if the late boat is not his. Please say it before the roster closes.',
    ],
  },
  {
    box: 'sick-notes',
    from: ['Tomasz Wilk', 'Yuki Hoshino', 'Bram Oosterling'],
    subject: ({ day }) => `Ill, back on ${day}`,
    lines: ({ day, ship }) => [
      `I have a fever and the doctor wants me to stay at home until ${day}.`,
      `The keys of ${ship} are in the safe, and the notes for the next watch are on the desk. Call me if something is not clear, only not before ten.`,
    ],
  },
  {
    box: 'training',
    from: ['Amara Nwosu', 'Seamanship School Westkapel <courses'],
    subject: ({ count }) => `Fire drill: ${(count % 5) + 8} minutes and 40 seconds`,
    lines: ({ ship, count }) => [
      `The drill on ${ship} took ${(count % 5) + 8} minutes and 40 seconds from alarm to boats. That is below the twelve that we may use.`,
      'Two things to do better: the door near the shop stays open by itself, and nobody counted the people of the kitchen. We do it again next month, at night.',
    ],
  },
  {
    box: 'coastguard',
    from: ['Coastguard, watch room <watch'],
    subject: ({ port }) => `Warning for shipping near ${port}`,
    lines: ({ port, count, time }) => [
      `From ${time} on wind of force 8 to 9 near ${port}, with gusts of ${count + 40} knots. Ships below 50 metres stay inside.`,
      'A buoy at the mouth of the channel is adrift. Report it when you see it, and keep a mile away. The next message comes in six hours.',
    ],
  },
  {
    box: 'customs',
    from: ['Customs, harbour post <post3'],
    subject: ({ count }) => `Papers of ${(count % 7) + 2} lorries`,
    lines: ({ port, count, time }) => [
      `${(count % 7) + 2} lorries for ${port} have no papers for their load yet. They cannot board at ${time} without them.`,
      'The drivers wait at gate C. We can help them until an hour before the ship leaves.',
    ],
  },
  {
    box: 'inspection',
    from: ['Shipping Inspectorate <visits'],
    subject: ({ ship, day }) => `Visit to ${ship} on ${day}`,
    lines: ({ ship, time, berth }) => [
      `We come on board of ${ship} at ${time}, berth ${berth}, for the yearly inspection. It takes most of the day.`,
      'We look at the boats, the fire doors, the papers of the crew and the bow door. Please have the list of last year at hand: three points on it were open.',
    ],
  },
  {
    box: ({ portBox }) => portBox,
    from: ['Quay of the harbour <quay'],
    subject: ({ port, berth }) => `${port}: berth ${berth} is free again`,
    lines: ({ berth, port, time }) => [
      `The crane at berth ${berth} is repaired. From ${time} on you can use both sides of the quay in ${port}.`,
      'The lamps on the pier are still off, so please keep the searchlight ready. Snow is cleared twice a day.',
    ],
  },
  {
    box: 'timetable-2027',
    from: ['Ines Achterberg', 'Sofie Lindqvist-Børgesen'],
    subject: ({ port, time }) => `Timetable 2027: ${port} at ${time}?`,
    lines: ({ port, time, count }) => [
      `If ${port} moves to ${time}, ${count * 11} people a week can catch the last bus. The crew then works twelve minutes longer.`,
      'I think that it is worth it. Can everybody look at the new sheet before Tuesday? After that it goes to the printer.',
    ],
  },
  {
    box: 'junk',
    from: ['Anchors Unlimited <offers', 'Grand Yacht Lottery <winner'],
    subject: ({ count }) => `${count} golden anchors for the price of one`,
    lines: ({ day }) => [
      `Dear harbour, you were chosen. This offer ends on ${day} and will never come back.`,
      'Reply with the number of your ship to get your anchors. Shipping is not included.',
    ],
  },
];

const minute = 60_000;
/** Ten minutes to five on the day of the ferries. As everywhere in the harbour, its own time is written as if it were UTC. */
export const mailNow = Date.parse('2026-12-26T16:50:00Z');
const shipNames = ['Meridiaan', 'Noorderlicht', 'Tij', 'Zilvermeeuw'];
const portNames = ['Veldhaven', 'Sundholm', 'Oosterbaai', 'Kråkvik', 'Lisse aan Zee'];
const dayName = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
/** `Intl` is slow, and there are only so many days. */
const dayNames = new Map<number, string>();
function nameOfDay(time: number): string {
  const day = Math.floor(time / 86_400_000);
  let name = dayNames.get(day);
  if (name === undefined) dayNames.set(day, (name = dayName.format(day * 86_400_000)));
  return name;
}

function factsOf(next: (most: number) => number, time: number): Facts {
  const ship = shipNames[next(4)]!;
  const port = portNames[next(5)]!;
  return {
    ship,
    shipBox: idOf(ship),
    port,
    portBox: idOf(port),
    time: `${String(6 + next(17)).padStart(2, '0')}:${String(next(12) * 5).padStart(2, '0')}`,
    berth: 1 + next(4),
    count: 2 + next(59),
    day: nameOfDay(time + (1 + next(20)) * 86_400_000),
  };
}

const seedOf = (id: string): number => (Number(id.slice(1)) * 31 + (id.startsWith('n') ? 7 : 1)) * 7919;
const plain = (name: string): string =>
  name
    .normalize('NFD')
    .replaceAll(/[^\p{L} ]|\p{M}/gu, '')
    .replaceAll('ø', 'o')
    .replaceAll(' ', '.')
    .toLowerCase();
const senders = new Map<string, { from: string; address: string }>();
function senderOf(text: string): { from: string; address: string } {
  let sender = senders.get(text);
  if (!sender) {
    const [from = '', box] = text.split(' <');
    if (box) sender = { from, address: `${box}@${plain(from).replaceAll('.', '-')}.example` };
    else if (text === 'ليلى حداد') sender = { from, address: 'layla.haddad@veldhaven.example' };
    else sender = { from, address: `${plain(from)}@${passengers.includes(from) ? 'post' : 'veldhaven'}.example` };
    senders.set(text, sender);
  }
  return sender;
}

function make(id: string, time: number, age: number): Message {
  const next = numbersFrom(seedOf(id));
  const kind = kinds[next(kinds.length)]!;
  const facts = factsOf(next, time);
  const own = typeof kind.box === 'string' ? kind.box : kind.box(facts);
  // What came lately is in the inbox, and of what is old most is in the archive.
  const luck = next(1000);
  let box = own;
  if (own !== 'junk') {
    if (luck < (age < 300 ? 620 : age < 3000 ? 70 : 4)) box = 'inbox';
    else if (age > 300 && luck > 420) box = 'archive';
  }
  const isNew = box === 'inbox' ? next(100) < (age < 60 ? 55 : 6) : age < 2500 && box !== 'archive' && next(100) < 4;
  let sender = kind.from[next(kind.from.length)]!;
  // They write about their own ship and their own harbour.
  if (sender.startsWith('Bridge')) sender = `Bridge of ${facts.ship}`;
  if (sender.startsWith('Quay')) sender = `Quay of ${facts.port} <quay`;
  return {
    id,
    box,
    ...senderOf(sender),
    subject: kind.subject(facts),
    start: kind.lines(facts)[0],
    time,
    unread: isNew,
    flagged: box !== 'junk' && next(1000) < 9,
  };
}

/** The newest first. */
export function makeMail(count: number): readonly Message[] {
  const gaps = numbersFrom(26);
  let time = mailNow - 7 * minute;
  return Array.from({ length: count }, (_, age) => {
    const message = make(`m${age + 1}`, time, age);
    time -= (4 + gaps(98)) * minute;
    return message;
  });
}

/** The next message that comes in. */
export const newMail = (number: number): Message => ({
  ...make(`n${number}`, mailNow + number * minute, 0),
  box: 'inbox',
  unread: true,
  flagged: false,
});

/** What stands below the first lines. */
export function restOf({ id, time }: Message): readonly string[] {
  const next = numbersFrom(seedOf(id));
  const kind = kinds[next(kinds.length)]!;
  return kind.lines(factsOf(next, time)).slice(1);
}
