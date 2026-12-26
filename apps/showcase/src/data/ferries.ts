/**
 * Veldhaven Ferries, a company that does not exist, on one winter day. Every page of the showcase uses the same world.
 * Fixed values, so that screenshots are the same on every run.
 */

export type CrossingStatus = 'boarding' | 'cancelled' | 'delayed' | 'onTime';

export interface Crossing {
  id: string;
  /** Local time in 24 hours. */
  time: string;
  from: string;
  to: string;
  ship: string;
  berth: string;
  status: CrossingStatus;
  /** Minutes. */
  delay: number;
  passengers: number;
  cars: number;
  captain: string;
  notice: string;
}

export const ports = ['Veldhaven', 'Sundholm', 'Oosterbaai', 'Kråkvik', 'Lisse aan Zee'] as const;

export const ships = [
  { name: 'Meridiaan', passengers: 900, cars: 118 },
  { name: 'Noorderlicht', passengers: 640, cars: 84 },
  { name: 'Tij', passengers: 320, cars: 0 },
  { name: 'Zilvermeeuw', passengers: 450, cars: 52 },
] as const;

export const crew = [
  'Ines Achterberg',
  'Tomasz Wilk',
  'Amara Nwosu',
  'Yuki Hoshino',
  'ليلى حداد',
  'Bram Oosterling',
  'Sofie Lindqvist-Børgesen',
] as const;

export const today = 'Saturday 26 December';

export const crossings: readonly Crossing[] = [
  {
    id: '1615-oosterbaai',
    time: '16:15',
    from: 'Veldhaven',
    to: 'Oosterbaai',
    ship: 'Tij',
    berth: '2',
    status: 'boarding',
    delay: 0,
    passengers: 288,
    cars: 0,
    captain: 'Tomasz Wilk',
    notice: '',
  },
  {
    id: '1740-sundholm',
    time: '17:40',
    from: 'Veldhaven',
    to: 'Sundholm',
    ship: 'Noorderlicht',
    berth: '4',
    status: 'delayed',
    delay: 35,
    passengers: 512,
    cars: 79,
    captain: 'Sofie Lindqvist-Børgesen',
    notice: 'Waiting for the train from the south. Coffee is free on deck 5.',
  },
  {
    id: '1905-krakvik',
    time: '19:05',
    from: 'Veldhaven',
    to: 'Kråkvik',
    ship: 'Zilvermeeuw',
    berth: '1',
    status: 'cancelled',
    delay: 0,
    passengers: 131,
    cars: 22,
    captain: 'ليلى حداد',
    notice: 'The northern terminal is closed because of the storm.',
  },
  {
    id: '2030-lisse',
    time: '20:30',
    from: 'Veldhaven',
    to: 'Lisse aan Zee',
    ship: 'Tij',
    berth: '2',
    status: 'onTime',
    delay: 0,
    passengers: 96,
    cars: 0,
    captain: 'Yuki Hoshino',
    notice: '',
  },
  {
    id: '2310-sundholm',
    time: '23:10',
    from: 'Veldhaven',
    to: 'Sundholm',
    ship: 'Meridiaan',
    berth: '4',
    status: 'onTime',
    delay: 0,
    passengers: 214,
    cars: 61,
    captain: 'Ines Achterberg',
    notice: '',
  },
];

export interface LogEntry {
  /** Local time in 24 hours. */
  time: string;
  text: string;
  /** Passengers got it too. */
  message: boolean;
}

/** What happened to a crossing, by its id. Oldest first. */
export const logs: Readonly<Record<string, readonly LogEntry[]>> = {
  '1615-oosterbaai': [
    { time: '15:20', text: 'Tij arrived at berth 2.', message: false },
    { time: '15:45', text: 'Boarding started.', message: true },
  ],
  '1740-sundholm': [
    { time: '14:05', text: 'Fuel for two crossings taken on board.', message: false },
    { time: '15:30', text: 'Moved from berth 3 to berth 4.', message: true },
    { time: '16:10', text: 'The train from the south reported 30 minutes late.', message: false },
    { time: '16:25', text: 'New departure 35 minutes later.', message: true },
    { time: '16:26', text: 'Free coffee on deck 5.', message: true },
  ],
  '1905-krakvik': [
    { time: '12:40', text: 'Storm warning for the northern terminal.', message: false },
    { time: '13:15', text: 'Crossing cancelled, tickets paid back.', message: true },
  ],
  '2030-lisse': [{ time: '15:00', text: 'Captain changed to Yuki Hoshino.', message: false }],
};
