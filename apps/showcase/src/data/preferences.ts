import type { ChoiceOption } from '@helico-tech/ui';
import { crew, ports } from './ferries';

/**
 * Every setting of the ferry company, as data. So one page can draw them all, and the search finds them by their words.
 */

export type SettingValue = boolean | number | string | readonly string[];

interface Base {
  id: string;
  label: string;
  description?: string;
  /** What a word means, for who does not know it. Nobody needs it to choose. */
  tip?: string;
  /** Other words that people search with. */
  words?: string;
  /** Who can change it, when that is somebody else. Empty when the section already says it. */
  locked?: string;
  /** Only means something while this switch is on. */
  needs?: string;
  /** What the server says the first time. The second time works. */
  fails?: string;
}

export type Setting = Base &
  (
    | { kind: 'cards' | 'segments'; value: string; options: readonly ChoiceOption[] }
    | { kind: 'checks'; value: readonly string[]; options: readonly ChoiceOption[] }
    | { kind: 'number'; value: number; min: number; max: number; step?: number; unit?: string }
    | { kind: 'select'; value: string; options: readonly { value: string; label: string; description?: string }[] }
    | { kind: 'search'; value: string; options: readonly { value: string; label: string }[] }
    | { kind: 'slider'; value: number; min: number; max: number; step?: number; unit?: string }
    // The value is all of them, in the order that people gave them.
    | { kind: 'order'; value: readonly string[] }
    | { kind: 'switch'; value: boolean }
    | { kind: 'area'; value: string; max: number }
    | {
        kind: 'text';
        value: string;
        required?: boolean;
        /** What it must look like, and what to say when it does not. */
        shape?: readonly [RegExp, string];
        /** Only the server knows these. */
        refused?: (text: string) => string | null;
        autoComplete?: string;
        type?: 'email' | 'tel' | 'text' | 'url';
      }
  );

export interface Section {
  id: string;
  title: string;
  description?: string;
  /** Changes wait for a button. Everywhere else they work at once. */
  saves?: boolean;
  layout?: 'columns';
  settings: readonly Setting[];
}

export interface Panel {
  id: string;
  title: string;
  group: 'Company' | 'You';
  sections: readonly Section[];
  /** Words of what the panel has besides settings. */
  words?: string;
}

const same = (...labels: readonly string[]): { value: string; label: string }[] =>
  labels.map((label) => ({ value: label, label }));

const mailShape = [/^\S+@\S+\.\S+$/, 'Enter a full email address, such as name@veldhaven.example.'] as const;
const admin = 'Amara Nwosu decides this for the whole company.';
const takenNames = new Set(['ferry', 'harbour', 'police']);
/** Where our people live: all along the coast, and not only where our ships go. */
const homePorts = [
  ...new Set([
    ...ports,
    ...'Skarholm,Andersund,Birkenes,Dalvik aan Zee,Egmar,Fjellhavn,Grauwe Sluis,Hollum,IJzerhaven,Jarlsø,Klippestad'.split(
      ',',
    ),
    ...'Langeoog Süd,Middelsund,Nieuwe Haven,Oude Haven,Pieterzand,Ravnkjær,Schelphoek,Tjøme,Uithaven,Westerende'.split(
      ',',
    ),
  ]),
].toSorted((a, b) => a.localeCompare(b, 'nl'));
const hours = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, '0')}:00`);

const profile: Panel = {
  id: 'profile',
  title: 'Profile',
  group: 'You',
  sections: [
    {
      id: 'contact',
      title: 'Name and contact',
      description: 'Your crew sees this in the roster.',
      saves: true,
      layout: 'columns',
      settings: [
        {
          id: 'name',
          label: 'Full name',
          kind: 'text',
          value: 'Ines Achterberg',
          required: true,
          autoComplete: 'name',
        },
        { id: 'badge', label: 'Name on your badge', kind: 'text', value: 'Ines', words: 'nickname' },
        {
          id: 'mail',
          label: 'Email address',
          kind: 'text',
          type: 'email',
          value: 'ines.achterberg@veldhaven.example',
          locked: 'You sign in with it. The harbour office can change it.',
        },
        {
          id: 'phone',
          label: 'Phone on duty',
          kind: 'text',
          type: 'tel',
          autoComplete: 'tel',
          value: '+31 88 555 01 47',
          required: true,
          shape: [/^\+?[\d ()-]{8,}$/, 'Enter at least 8 digits, for example +31 88 555 01 47.'],
        },
        {
          id: 'home-port',
          label: 'Home port',
          description: 'Where you want your shift to end.',
          kind: 'search',
          value: 'Veldhaven',
          words: 'harbour town',
          options: same(...homePorts),
        },
        {
          id: 'language',
          label: 'Language',
          kind: 'select',
          value: 'en',
          words: 'taal sprache språk لغة',
          options: [
            { value: 'nl', label: 'Nederlands' },
            { value: 'en', label: 'English' },
            { value: 'no', label: 'Norsk bokmål' },
            { value: 'de', label: 'Deutsch' },
            { value: 'ar', label: 'العربية' },
          ],
        },
      ],
    },
    {
      id: 'absence',
      title: 'When you are away',
      settings: [
        { id: 'away', label: 'Somebody takes over', kind: 'switch', value: false, words: 'holiday vacation leave' },
        {
          id: 'deputy',
          label: 'Your deputy',
          description: 'Gets your messages and may sign for you.',
          kind: 'select',
          value: 'Tomasz Wilk',
          needs: 'away',
          options: same(...crew.filter((name) => name !== 'Ines Achterberg')),
        },
      ],
    },
  ],
};

const appearance: Panel = {
  id: 'appearance',
  title: 'Appearance',
  group: 'You',
  sections: [
    {
      id: 'look',
      title: 'Screen',
      description: 'You see each change at once.',
      settings: [
        {
          id: 'scheme',
          label: 'Light or dark',
          kind: 'segments',
          value: 'system',
          words: 'theme night colour',
          options: [
            { value: 'system', label: 'Automatic' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ],
        },
        {
          id: 'accent',
          label: 'Colour of buttons',
          kind: 'select',
          value: 'default',
          words: 'accent theme',
          options: [
            { value: 'default', label: 'Standard' },
            { value: 'blue', label: 'Blue' },
            { value: 'teal', label: 'Teal' },
            { value: 'green', label: 'Green' },
            { value: 'yellow', label: 'Yellow' },
            { value: 'orange', label: 'Orange' },
            { value: 'pink', label: 'Pink' },
            { value: 'purple', label: 'Purple' },
            { value: 'gray', label: 'Grey' },
          ],
        },
        {
          id: 'density',
          label: 'Space between rows',
          kind: 'segments',
          value: 'regular',
          words: 'density compact size',
          options: [
            { value: 'compact', label: 'Little' },
            { value: 'regular', label: 'Normal' },
            { value: 'relaxed', label: 'Much' },
          ],
        },
        {
          id: 'transparency',
          label: 'Solid sidebars and menus',
          description: 'Nothing shines through. Easier to read on a sunny bridge.',
          kind: 'switch',
          value: false,
          words: 'transparency blur contrast',
        },
      ],
    },
    {
      id: 'formats',
      title: 'Times and numbers',
      settings: [
        {
          id: 'clock',
          label: 'Clock',
          kind: 'segments',
          value: '24',
          words: 'am pm hours',
          options: [
            { value: '24', label: '17:40' },
            { value: '12', label: '5:40 pm' },
          ],
        },
        {
          id: 'week',
          label: 'The week starts on',
          kind: 'select',
          value: 'Monday',
          options: same('Monday', 'Saturday', 'Sunday'),
        },
        {
          id: 'speed',
          label: 'Speed',
          kind: 'segments',
          value: 'knots',
          words: 'units kilometres',
          options: [
            { value: 'knots', label: 'Knots' },
            { value: 'km', label: 'km/h' },
          ],
        },
        {
          id: 'temperature',
          label: 'Temperature',
          kind: 'segments',
          value: 'c',
          words: 'units celsius fahrenheit',
          options: [
            { value: 'c', label: '°C' },
            { value: 'f', label: '°F' },
          ],
        },
      ],
    },
  ],
};

const notices: Panel = {
  id: 'notifications',
  title: 'Notifications',
  group: 'You',
  sections: [
    {
      id: 'events',
      title: 'Tell me about',
      settings: [
        { id: 'tell-late', label: 'Crossings that are late', kind: 'switch', value: true, words: 'delay' },
        {
          id: 'tell-after',
          label: 'Only when it is more than',
          kind: 'number',
          value: 15,
          min: 5,
          max: 120,
          step: 5,
          unit: 'min',
          needs: 'tell-late',
        },
        { id: 'tell-cancelled', label: 'Cancelled crossings', kind: 'switch', value: true },
        {
          id: 'tell-storm',
          label: 'Storm warnings',
          description: 'From the weather office of the northern strait.',
          kind: 'switch',
          value: false,
          words: 'wind weather',
          fails: 'The weather office does not answer.',
        },
        { id: 'tell-roster', label: 'Changes in my roster', kind: 'switch', value: true },
        {
          id: 'tell-safety',
          label: 'Safety messages',
          kind: 'switch',
          value: true,
          locked: 'Always on: every captain must get these.',
        },
      ],
    },
    {
      id: 'how',
      title: 'How and when',
      settings: [
        {
          id: 'channels',
          label: 'Where',
          kind: 'checks',
          value: ['phone', 'mail'],
          words: 'sms push email channel',
          options: [
            { value: 'phone', label: 'On my phone' },
            { value: 'mail', label: 'By email', description: 'One message each morning at 06:00.' },
            { value: 'sms', label: 'As a text message', description: 'Also without internet at sea.' },
          ],
        },
        {
          id: 'volume',
          label: 'Sound',
          kind: 'slider',
          value: 60,
          min: 0,
          max: 100,
          step: 5,
          unit: '%',
          words: 'volume',
        },
        { id: 'quiet', label: 'Quiet at night', kind: 'switch', value: true, words: 'do not disturb silence sleep' },
        { id: 'quiet-from', label: 'From', kind: 'select', value: '22:00', needs: 'quiet', options: same(...hours) },
        { id: 'quiet-to', label: 'Until', kind: 'select', value: '06:00', needs: 'quiet', options: same(...hours) },
      ],
    },
  ],
};

const security: Panel = {
  id: 'security',
  title: 'Security',
  group: 'You',
  words: 'devices sessions sign out computers passkey',
  sections: [
    {
      id: 'sign-in',
      title: 'Signing in',
      settings: [
        {
          id: 'second-step',
          label: 'Code on your phone',
          kind: 'switch',
          value: true,
          words: 'two factor second step authentication',
          locked: admin,
        },
        {
          id: 'sign-out-after',
          label: 'Sign out when I do nothing for',
          kind: 'select',
          value: '1 hour',
          words: 'session timeout',
          options: same('15 minutes', '1 hour', '8 hours', '30 days'),
        },
        { id: 'tell-sign-in', label: 'Email me about a new computer', kind: 'switch', value: true },
      ],
    },
  ],
};

const company: Panel = {
  id: 'company',
  title: 'Company',
  group: 'Company',
  sections: [
    {
      id: 'address',
      title: 'Name and address',
      description: 'Stands on every ticket and invoice.',
      saves: true,
      layout: 'columns',
      settings: [
        { id: 'legal-name', label: 'Legal name', kind: 'text', value: 'Veldhaven Ferries B.V.', required: true },
        {
          id: 'vat',
          label: 'VAT number',
          kind: 'text',
          value: 'NL000099998B57',
          words: 'tax btw',
          shape: [/^[A-Z]{2}[A-Z\d]{8,12}$/, 'Two letters and 8 to 12 digits or letters, without spaces.'],
        },
        { id: 'street', label: 'Street and number', kind: 'text', value: 'Oude Veerkade 12', required: true },
        { id: 'postcode', label: 'Postcode', kind: 'text', value: '1779 AB', required: true },
        { id: 'city', label: 'Town', kind: 'text', value: 'Veldhaven', required: true },
        {
          id: 'country',
          label: 'Country',
          kind: 'select',
          value: 'Netherlands',
          options: same('Denmark', 'Germany', 'Netherlands', 'Norway'),
        },
      ],
    },
    {
      id: 'offices',
      title: 'Offices',
      settings: [
        { id: 'open-from', label: 'Phones open at', kind: 'select', value: '07:00', options: same(...hours) },
        { id: 'open-to', label: 'Phones close at', kind: 'select', value: '21:00', options: same(...hours) },
        { id: 'open-sunday', label: 'Open on Sunday', kind: 'switch', value: false },
      ],
    },
  ],
};

const crossingsPanel: Panel = {
  id: 'crossings',
  title: 'Crossings',
  group: 'Company',
  sections: [
    {
      id: 'boarding',
      title: 'Boarding',
      settings: [
        {
          id: 'board-from',
          label: 'Opens before departure',
          kind: 'number',
          value: 45,
          min: 10,
          max: 120,
          step: 5,
          unit: 'min',
        },
        { id: 'board-to', label: 'Closes before departure', kind: 'number', value: 5, min: 2, max: 30, unit: 'min' },
        {
          id: 'turn',
          label: 'Shortest time in a harbour',
          description: 'From the first rope to the last.',
          tip: 'The clock starts when the first rope is on the quay, and stops when the last one is off it.',
          kind: 'number',
          value: 25,
          min: 10,
          max: 90,
          step: 5,
          unit: 'min',
        },
        {
          id: 'overbook',
          label: 'Sell more places than there are',
          description: 'Some people never come. Above 5% somebody stays on the quay most weeks.',
          kind: 'slider',
          value: 3,
          min: 0,
          max: 10,
          unit: '%',
          words: 'overbooking',
        },
      ],
    },
    {
      id: 'weather',
      title: 'Weather',
      settings: [
        {
          id: 'wind',
          label: 'No crossings from wind force',
          kind: 'slider',
          value: 9,
          min: 6,
          max: 12,
          words: 'storm beaufort',
          locked: 'Set by the coast guard on 1 November.',
          tip: 'Force 9 is 21 to 24 metres a second. A roof loses its first tiles, and a high ship cannot lie still at the quay.',
        },
        {
          id: 'waves',
          label: 'Warn the captain at waves of',
          description: 'The significant height.',
          tip: 'The mean of the highest third of all waves. One in a thousand is almost twice as high.',
          kind: 'number',
          value: 2.5,
          min: 0.5,
          max: 8,
          step: 0.5,
          unit: 'm',
        },
        {
          id: 'forecast',
          label: 'New forecast',
          kind: 'segments',
          value: '3h',
          options: [
            { value: '1h', label: '1 hour' },
            { value: '3h', label: '3 hours' },
            { value: '6h', label: '6 hours' },
          ],
        },
      ],
    },
    {
      id: 'harbours',
      title: 'Harbours',
      settings: [
        {
          id: 'port-order',
          label: 'Order of the harbours',
          description:
            'On the board, in the app and in every list to choose from. The busiest one first saves the most time.',
          kind: 'order',
          value: ports,
          words: 'ports sort list board',
        },
      ],
    },
  ],
};

const messages: Panel = {
  id: 'messages',
  title: 'Messages',
  group: 'Company',
  sections: [
    {
      id: 'automatic',
      title: 'To passengers',
      settings: [
        {
          id: 'auto',
          label: 'Send by itself when a ship is late',
          kind: 'switch',
          value: true,
          words: 'automatic delay',
        },
        {
          id: 'auto-after',
          label: 'Later than',
          kind: 'number',
          value: 15,
          min: 5,
          max: 60,
          step: 5,
          unit: 'min',
          needs: 'auto',
        },
        {
          id: 'languages',
          label: 'Languages',
          kind: 'checks',
          value: ['nl', 'en', 'no'],
          words: 'translation',
          options: [
            { value: 'nl', label: 'Nederlands' },
            { value: 'en', label: 'English' },
            { value: 'no', label: 'Norsk bokmål' },
            { value: 'ar', label: 'العربية' },
          ],
        },
      ],
    },
    {
      id: 'words',
      title: 'Words',
      description: 'Passengers get this under every message.',
      saves: true,
      settings: [
        {
          id: 'sender',
          label: 'Name of the sender',
          description: 'At most 11 letters or digits. It is what a phone shows.',
          kind: 'text',
          value: 'Veldhaven',
          required: true,
          words: 'sms',
          shape: [/^[A-Za-z\d]{1,11}$/, 'Use 1 to 11 letters or digits, without spaces.'],
          refused: (text) =>
            takenNames.has(text.toLowerCase()) ? `“${text}” belongs to somebody else. Choose another name.` : null,
        },
        {
          id: 'closing',
          label: 'Last line',
          kind: 'area',
          max: 160,
          value: 'Questions? Call 088 555 01 00, every day from 07:00 to 21:00. We are sorry that you must wait.',
        },
        {
          id: 'reply',
          label: 'Answers go to',
          kind: 'text',
          type: 'email',
          value: 'klantenservice@veldhaven.example',
          shape: mailShape,
        },
      ],
    },
  ],
};

const tickets: Panel = {
  id: 'tickets',
  title: 'Tickets',
  group: 'Company',
  sections: [
    {
      id: 'refunds',
      title: 'Money back',
      settings: [
        {
          id: 'refund',
          label: 'When a passenger cancels',
          kind: 'cards',
          value: 'day',
          words: 'refund',
          options: [
            { value: 'always', label: 'Always', description: 'Until the ship leaves. Costs about 4% of the sales.' },
            { value: 'day', label: 'Until the day before', description: 'After that half of the price.' },
            { value: 'never', label: 'Never', description: 'Only when we cancel the crossing ourselves.' },
          ],
        },
        {
          id: 'refund-limit',
          label: 'Ask a captain above',
          kind: 'number',
          value: 250,
          min: 0,
          max: 5000,
          step: 50,
          unit: '€',
        },
      ],
    },
    {
      id: 'prices',
      title: 'Special prices',
      settings: [
        { id: 'child', label: 'Child until the age of', kind: 'number', value: 11, min: 3, max: 18 },
        { id: 'bikes', label: 'Bicycles travel free', kind: 'switch', value: true },
        { id: 'dogs', label: 'Dogs travel free', kind: 'switch', value: true },
        { id: 'group', label: 'Group from', kind: 'number', value: 10, min: 5, max: 50, unit: 'people' },
        {
          id: 'islanders',
          label: 'Discount for islanders',
          kind: 'slider',
          value: 40,
          min: 0,
          max: 100,
          step: 5,
          unit: '%',
        },
      ],
    },
  ],
};

const access: Panel = {
  id: 'access',
  title: 'Access',
  group: 'Company',
  words: 'roles rights permissions',
  sections: [
    {
      id: 'rights',
      title: 'Who may do what',
      description: admin,
      settings: ['Cancel a crossing', 'Give money back', 'Change the timetable', 'See the pay of others'].map(
        (label, index): Setting => ({
          id: `right-${index + 1}`,
          label,
          kind: 'select',
          value: ['Captains', 'Office', 'Office', 'Nobody'][index]!,
          locked: '',
          options: same('Everybody', 'Captains', 'Office', 'Nobody'),
        }),
      ),
    },
  ],
};

const connections: Panel = {
  id: 'connections',
  title: 'Connections',
  group: 'Company',
  words: 'integrations api',
  sections: [
    {
      id: 'services',
      title: 'Other systems',
      settings: [
        {
          id: 'trains',
          label: 'Trains of the south',
          description: 'Ships wait when a train is late.',
          kind: 'switch',
          value: true,
        },
        {
          id: 'cameras',
          label: 'Cameras on the quay',
          description: 'Last picture 3 minutes ago.',
          kind: 'switch',
          value: true,
          fails: 'The cameras in Kråkvik are offline.',
        },
        {
          id: 'books',
          label: 'Bookkeeping',
          description: 'Sends the sales each night at 02:00.',
          kind: 'switch',
          value: true,
        },
        { id: 'lost', label: 'Lost and found of the island', kind: 'switch', value: false },
      ],
    },
  ],
};

const invoices: Panel = {
  id: 'invoices',
  title: 'Invoices',
  group: 'Company',
  words: 'billing payment',
  sections: [
    {
      id: 'sending',
      title: 'Sending',
      saves: true,
      settings: [
        {
          id: 'invoice-mail',
          label: 'Send to',
          kind: 'text',
          type: 'email',
          value: 'administratie@veldhaven.example',
          required: true,
          shape: mailShape,
        },
        { id: 'invoice-copy', label: 'Copy to', kind: 'text', type: 'email', value: '', shape: mailShape },
        { id: 'invoice-text', label: 'Your reference', kind: 'text', value: 'VF-2026-HAVENKANTOOR-NOORD' },
      ],
    },
    {
      id: 'rhythm',
      title: 'Rhythm',
      settings: [
        {
          id: 'invoice-when',
          label: 'One invoice for each',
          kind: 'segments',
          value: 'month',
          options: [
            { value: 'month', label: 'Month' },
            { value: 'quarter', label: 'Quarter' },
            { value: 'year', label: 'Year' },
          ],
        },
        {
          id: 'invoice-format',
          label: 'File',
          kind: 'select',
          value: 'PDF',
          options: same('PDF', 'PDF and XML', 'Paper'),
        },
      ],
    },
  ],
};

const data: Panel = {
  id: 'data',
  title: 'Data',
  group: 'Company',
  words: 'archive delete close account danger export',
  sections: [
    {
      id: 'keeping',
      title: 'How long we keep things',
      settings: [
        {
          id: 'keep-names',
          label: 'Names of passengers',
          kind: 'select',
          value: '1 year',
          words: 'privacy gdpr',
          options: same('30 days', '1 year', '7 years'),
        },
        {
          id: 'keep-video',
          label: 'Pictures of the cameras',
          kind: 'number',
          value: 14,
          min: 1,
          max: 28,
          unit: 'days',
          words: 'privacy',
        },
        {
          id: 'keep-sales',
          label: 'Sales',
          kind: 'select',
          value: '7 years',
          locked: 'The law says seven years.',
          options: same('7 years'),
        },
      ],
    },
  ],
};

export const panels: readonly Panel[] = [
  profile,
  appearance,
  notices,
  security,
  company,
  crossingsPanel,
  messages,
  tickets,
  access,
  connections,
  invoices,
  data,
];

export const settingsList: readonly Setting[] = panels.flatMap(({ sections }) =>
  sections.flatMap(({ settings }) => settings),
);

export interface Session {
  id: string;
  device: string;
  place: string;
  when: string;
  kind: 'computer' | 'phone' | 'ship';
}

export const sessions: readonly Session[] = [
  { id: 'this', device: 'This computer', place: 'Veldhaven, harbour office', when: 'Now', kind: 'computer' },
  { id: 'phone', device: 'Phone of Ines', place: 'Veldhaven', when: '10 minutes ago', kind: 'phone' },
  {
    id: 'bridge',
    device: 'Bridge computer of Zilvermeeuw',
    place: 'At sea, 12 miles west of Lisse aan Zee',
    when: 'Yesterday',
    kind: 'ship',
  },
  { id: 'krakvik', device: 'Office computer', place: 'Kråkvik terminal', when: 'Tue 15 Dec', kind: 'computer' },
  { id: 'old', device: 'Tablet that nobody knows', place: 'Oosterbaai', when: 'Mon 2 Nov', kind: 'phone' },
];
