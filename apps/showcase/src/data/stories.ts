/** The blog of Veldhaven Ferries. People, ships and events are invented, as in all pages of the showcase. */

export const topics = ['At sea', 'Harbour', 'People', 'Ships', 'Timetable'] as const;
export type Topic = (typeof topics)[number];

export interface Story {
  id: string;
  title: string;
  topic: Topic;
  writer: string;
  /** A day such as "2026-12-21". */
  day: string;
  /** What stands under the title in a list, and above the text on the page. */
  lead: string;
  /** Paragraphs. The long story has a page of its own instead. */
  text: readonly string[];
  /** A drawing in `public/pictures`. */
  picture: string | null;
  /** What the picture shows. */
  alt: string;
}

export const pictureSize = { width: 1600, height: 900 } as const;
export const pictureOf = ({ picture }: Pick<Story, 'picture'>): string | null =>
  picture === null ? null : `${import.meta.env.BASE_URL}pictures/${picture}.svg`;

/** What each drawing shows. */
export const alts = {
  bollard: 'A thick rope around a bollard on the quay',
  bridge: 'The bow and the evening sun, from the bridge of a ferry',
  chart: 'A sea chart with a dashed line between two ports',
  coffee: 'A cup of coffee and a ticket at the window of a ferry',
  crane: 'A crane lifts a red container at night',
  ferry: 'A ferry at sea in front of the evening sun',
  fog: 'A ferry comes out of the fog behind a red buoy',
  gull: 'A gull stands on the rail of a ship',
  harbour: 'Coloured houses along a quay, and a ferry that leaves',
  horn: 'A brass horn on the wood of the after deck',
  ice: 'A red ferry between sheets of ice',
  lighthouse: 'A lighthouse on a cliff, with its beam over the sea',
  night: 'A ferry with all its lights on, under the moon',
  propeller: 'A mechanic in front of a new propeller, as high as two people',
  storm: 'A ferry climbs a wave under dark clouds',
  train: 'The evening train comes into the harbour',
} as const;

const mila = 'Mila Okonkwo';
const joris = 'Joris Veenstra';
const noor = 'Noor El Amrani';
const tomasz = 'Tomasz Wilk';

const story = (
  id: string,
  day: string,
  topic: Topic,
  writer: string,
  picture: string | null,
  title: string,
  lead: string,
  ...text: string[]
): Story => ({
  id,
  day,
  topic,
  writer,
  picture,
  title,
  lead,
  text,
  alt: (alts as Readonly<Record<string, string>>)[picture ?? ''] ?? '',
});

/** The one that is written out in full, in `pages/parts/early.tsx`. */
export const longStoryId = 'early';

/** The newest first. */
export const stories: readonly Story[] = [
  story(
    longStoryId,
    '2026-12-21',
    'Timetable',
    mila,
    'storm',
    'Why the 07:10 to Skarholm left early',
    'Nineteen minutes, eleven cars and one question that nobody on the quay wanted to answer. What happened on Thursday, and what we do from now on.',
  ),
  story(
    'coffee',
    '2026-12-16',
    'At sea',
    joris,
    'coffee',
    'Coffee is free when we are late',
    'It costs us 38 cents a cup. It took us eleven years to find out what it saves.',
    'The rule is simple: more than fifteen minutes late, and the coffee on deck 5 is free until the ship is at the quay. In the first winter we counted 9,400 cups. We also counted the letters of people who were angry, and there were half as many.',
    'Nobody is less late with a cup in the hand. But somebody has said sorry, and said it in a way that is warm.',
  ),
  story(
    'propeller',
    '2026-12-11',
    'Ships',
    noor,
    'propeller',
    'Six tonnes of bronze through a door that is ten centimetres too small',
    'Buitengaats gets a new propeller. First we had to take the wall out.',
    'A propeller does not wear out from turning. It wears out from sand, from small stones and from the thousands of tiny bubbles that fall apart on its blades. The old one of Buitengaats had lost four kilos in nine years, all of it at the edge, where it counts.',
    'The new one has four blades again, but wider ones with a longer curve. It turns a little slower and is a lot quieter, and the people in the cabins above it will notice that first.',
  ),
  story(
    'turned-round',
    '2026-12-04',
    'People',
    mila,
    'ferry',
    'She is well again',
    'Eilandwind turned round for one passenger. 311 others came home fifty minutes late, and wrote to ask how she was.',
    'Going back is the easiest choice that a captain has, and the one that people ask most about. There was a doctor on board, there was a harbour twelve miles behind us, and the next one was thirty miles ahead. That is the whole sum.',
    'We had 46 messages the next day. Four were about the delay.',
  ),
  story(
    'fog',
    '2026-11-27',
    'At sea',
    tomasz,
    'fog',
    'How to find a pier that you cannot see',
    'Fog has no sound, and that is what makes it hard. A captain explains what he listens to.',
    'You drive slower, everybody knows that. What people do not know is that you also open the windows. The horn of the pier at Oosterbaai gives two short tones every thirty seconds, and it sounds different over open water than over the shallow part.',
    'The screens are better than my ears. I still open the windows.',
  ),
  story(
    'winter-timetable',
    '2026-11-20',
    'Timetable',
    joris,
    'chart',
    'The winter timetable, and the eleven crossings that we took out',
    'Fewer ships until March, and more minutes between them. A list of what changes, and why.',
    'In winter one crossing in nine comes too late. Most of them are late because the one before was. So we took eleven crossings out and gave their minutes to the others: every ship now has at least 25 minutes at the quay, and it had 15.',
    'It looks like less. In the first two weeks it was more: 340 people a day more came home at the time on their ticket.',
  ),
  story(
    'gull',
    '2026-11-13',
    'At sea',
    mila,
    'gull',
    'The gull that takes the 13:30',
    'It gets on in Veldhaven and gets off in Oosterbaai, four days a week. It has never paid.',
    'The crew of Zilvermeeuw calls it Hendrik. It sits on the third post from the back, on the side without wind, and leaves when the bow door opens. In three years it has missed the ship twice, both times on the day that the clocks changed.',
  ),
  story(
    'bow-door',
    '2026-11-05',
    'Ships',
    noor,
    'bridge',
    'What the red lamp at the bow door means',
    'It has gone on four times this year, and every time we stayed at the quay. A short tour of the most careful part of the ship.',
    'There are two doors and six switches. When one switch says something else than its neighbour, the lamp goes on and the engines do not get more than a third of their power. The bridge cannot turn that off, and that is on purpose.',
    'Three of the four times it was a bit of rope. The fourth time it was the switch itself.',
  ),
  story(
    'train',
    '2026-10-30',
    'Timetable',
    joris,
    'train',
    'We wait for the train now',
    'Up to 35 minutes, when there are more than forty of you on it.',
    'Until last year the last ship left at its time, also when the train from the south stood still in the fields with 200 people in it. They slept in the station. It cost us one evening on that platform to change the rule.',
  ),
  story(
    'brass-band',
    '2026-10-23',
    'People',
    mila,
    'horn',
    'Forty-one musicians and a ship without a stage',
    'The brass band of Kråkvik missed its concert, and gave it on the after deck.',
    'The hall had closed at ten. We were at the quay at twenty past. So they opened their cases, and 280 people who only wanted to go home stayed on board until a quarter to twelve.',
    'We have asked them again for the spring. This time we will be late on purpose.',
  ),
  story(
    'berth-4',
    '2026-10-14',
    'Harbour',
    joris,
    'bollard',
    'Berth 4 gets eleven metres longer',
    'The Meridiaan sticks out by nine. We add two for the next ship.',
    'From January to April there are piles in the ground, a crane in the way and a fence where you are used to walking. The ships of berth 4 use berth 3 for those weeks, and two of the evening crossings leave ten minutes later.',
  ),
  story(
    'night-shift',
    '2026-10-02',
    'People',
    noor,
    'night',
    'The people who clean a ship between 01:00 and 04:30',
    'Four people, 900 chairs, and one glove every night.',
    'They start at the top, because dust falls. By half past two they are at the car deck, and by four the ship smells of soap and coffee. What they find goes in a box in the office: 212 gloves this year, all of them left ones, as it seems.',
  ),
  story(
    'lighthouse',
    '2026-09-25',
    'Harbour',
    mila,
    'lighthouse',
    'The last lighthouse with somebody in it',
    'Every hour he writes down what he sees. Our captains read it before anything else.',
    'The lamp has worked by itself since 1988. The man has stayed, because a camera shows what the weather is and he writes what it is going to be. "Swell from the north, does not belong to this wind" is a sentence that has kept two ships in the harbour.',
  ),
  story(
    'ice',
    '2026-09-18',
    'At sea',
    tomasz,
    'ice',
    'The winter that the sea stood still',
    'In February 1996 the crossing to Kråkvik took nine hours. A captain who was a boy on board then looks back.',
    'My mother had bread with her for one meal. By the evening the whole ship ate from everybody’s bags. I remember the sound best: ice does not crack along a ship, it sings.',
  ),
  story(
    'names',
    '2026-09-09',
    'Ships',
    joris,
    'harbour',
    'Why all our ships have the names of birds, winds and stars',
    'There is a list, there is a rule, and there is one ship that breaks it.',
    'The rule is from 1954: no people, no places. A person can fall from grace and a place can close its harbour, but nobody has ever been angry with a wulp. The list has 41 names left. Loods is the exception, and nobody knows who let it through.',
  ),
  story(
    'crane',
    '2026-08-28',
    'Harbour',
    noor,
    'crane',
    'A night with the crane driver',
    'She sits 32 metres above the quay and sees the whole harbour, and nobody ever looks up.',
    'A box of twelve tonnes hangs on four wires and wants to swing. The trick is to let it, and to be there when it comes back. She learned that from her father, and he learned it with bags of coffee.',
  ),
  story(
    'bridge-visit',
    '2026-08-19',
    'At sea',
    tomasz,
    'bridge',
    'Yes, you may look at the bridge',
    'On Sundays, in good weather, eight at a time. The best questions come from people under ten.',
    'Last week: "Who tells you when to stop?" I have been thinking about it since. The harbour tells me where, the tide tells me when, and the ship tells me how. But stopping is the one thing that I have to know myself.',
  ),
  story(
    'dogs',
    '2026-08-07',
    'At sea',
    mila,
    'ferry',
    'Dogs may come upstairs',
    'After a trial of ten weeks, 1,130 dogs and one parrot.',
    'There is now a part of deck 6 with a floor that is easy to clean and a bowl at every table. We asked passengers without a dog too. Seven out of ten were for it, and one asked if she could sit there as well.',
  ),
  story(
    'app',
    '2026-07-31',
    'Timetable',
    joris,
    null,
    'The app says “late” sooner',
    'We used to wait until we were sure. Now we tell you when we are worried.',
    'A message at 17:20 that the 17:40 is late helps nobody: you are at the quay already. So since July the app says it when the chance is one in three. It is wrong more often now, and people like it better. We asked.',
  ),
  story(
    'paint',
    '2026-07-24',
    'Ships',
    noor,
    'propeller',
    'Four hundred litres of blue',
    'A ship is painted from the bottom up, in five layers, and the first one is the colour of milk.',
    'The colour that you see is the thinnest layer of all. Under it are two that keep the water out and two that keep the other two in place. A hull takes nine days, if it does not rain. It rained.',
  ),
  story(
    'swimmers',
    '2026-07-16',
    'Harbour',
    mila,
    // One that is not there, because that happens on every site.
    'beach',
    'Please do not swim behind the ships',
    'It is warm, the water looks quiet, and it is not. What a propeller does to a harbour of eight metres deep.',
    'When a ferry leaves, it moves as much water as there is in a swimming pool every two seconds. You do not see it from the quay. North of the pier there is a beach with a ladder, a shower and somebody who looks out for you.',
  ),
  story(
    'first-day',
    '2026-07-03',
    'People',
    tomasz,
    'bridge',
    'My first day as a captain, and the thing that I forgot',
    'I had learned four hundred pages by heart. Nobody had told me that I had to say good morning.',
    'You take the microphone, and 640 people stop talking. I gave them the wind, the depth and the time of arrival. The cook came up afterwards and said: "They did not know whether to sit down or to put on their life jackets."',
  ),
  story(
    'silent-ship',
    '2026-06-26',
    'Ships',
    noor,
    'night',
    'A ship that you cannot hear',
    'Sterns sails on batteries in the harbour. The gulls needed a week to get used to it.',
    'The last mile is the one that everybody on land hears, so that is the one we made quiet. The batteries weigh as much as nine cars. They are full again after 25 minutes at the quay, which is one more reason why the ships stay longer now.',
  ),
  story(
    'lost-things',
    '2026-06-18',
    'People',
    mila,
    'coffee',
    'What you left on board in 2025',
    '4,112 things, of which 388 umbrellas, one wedding dress and a tuba.',
    'The tuba was fetched after two days, the dress after four months. We keep everything for a year. After that the umbrellas go to the crew, and that is why you never see one of us get wet.',
  ),
  story(
    'cadets',
    '2026-06-05',
    'People',
    tomasz,
    'chart',
    'Nine cadets and a paper map',
    'The screens are off for one crossing a year. This is what happened on it.',
    'They found the island. They found it four minutes late and from the wrong side, but they found it. One of them had kept the time with her pulse, because her watch was in her other coat.',
  ),
  story(
    'bridge-of-birds',
    '2026-05-29',
    'At sea',
    mila,
    'gull',
    'Slower past the sandbank until August',
    'Four hundred seals have their young there. It costs us six minutes.',
    'We asked the people who count them what helps most. Not farther away, they said, but slower: a wave of twenty centimetres is nothing for a ship and a wall for an animal of ten days old.',
  ),
  story(
    'kitchen',
    '2026-05-20',
    'People',
    joris,
    'coffee',
    'Soup for 640 in a kitchen of nine square metres',
    'The cook of the Noorderlicht has three rules. The first is about lids.',
    'Everything has a lid, everything has a hook, and nothing is ever full. In a wind of force 7 he makes tomato soup, because it is thick. Clear soup is for summer.',
  ),
  story(
    'old-tickets',
    '2026-05-08',
    'Harbour',
    joris,
    'coffee',
    'A box of tickets from 1961',
    'Somebody found them behind a wall in the old station. We found the man who sold them.',
    'He is 87. He remembered the number of the last one, and he was right. A crossing cost 2.40 then, and a bicycle went free. A bicycle still goes free.',
  ),
  story(
    'mist-horn',
    '2026-04-24',
    'Harbour',
    noor,
    'fog',
    'The horn is half a tone lower',
    'It was repaired in March. Eleven people wrote to say that it is not right.',
    'They are correct. The new membrane is a little thicker. The harbour of Oosterbaai now says B flat, and it said B for sixty years. We have ordered another one.',
  ),
  story(
    'wind-numbers',
    '2026-04-10',
    'At sea',
    tomasz,
    'storm',
    'Force 8 is not twice as much as force 4',
    'It pushes eight times as hard. Why the numbers of the wind say less than you think.',
    'From 4 to 8 the speed of the wind is almost three times as high, and what pushes a ship aside is the square of that. That is why we sail at 7 without a second thought, and call each other at 8. At 9 we are at home.',
  ),
  story(
    'bicycles',
    '2026-03-27',
    'Timetable',
    mila,
    'train',
    'Bicycles board first now',
    'Two minutes earlier for you, four minutes for everybody else.',
    'Cyclists used to wait behind the last truck. Now they go in front of the first car, to racks at the side. It looks like a favour. It is a sum: 40 bicycles between cars take four minutes, and 40 bicycles before them take none.',
  ),
  story(
    'stars',
    '2026-03-13',
    'At sea',
    tomasz,
    'night',
    'We turn the lights off at 22:45',
    'Not all of them. But on deck 7 it is dark for ten minutes, once a week.',
    'Halfway to Sundholm the nearest street lamp is 22 miles away. On a clear Wednesday you can see your own shadow from the stars. Bring a coat, and do not look at your phone: it takes your eyes twenty minutes to forgive you.',
  ),
  story(
    'steel',
    '2026-02-27',
    'Ships',
    noor,
    'crane',
    'The next ship is a sheet of steel now',
    'It is 14 millimetres thick and lies in a hall in Sandvik. In 2028 it is called Fjordlys II.',
    'I went to see it. You can walk on it, and you hear your own steps come back. They asked me to write my name on the inside, where nobody will ever look. I did.',
  ),
  story(
    'postman',
    '2026-02-13',
    'People',
    mila,
    'harbour',
    'The postman of Skarholm has the best seat',
    'He has sailed 7,300 times, in the same chair, and has never seen the end of the film.',
    'The film starts when we leave, and it is eleven minutes longer than the crossing. He has asked us not to tell him.',
  ),
  story(
    'frozen-locks',
    '2026-01-30',
    'Harbour',
    joris,
    'ice',
    'What salt does to a pier, and sand does to your shoes',
    'We stopped with salt on the quay. It is more work, and the steel lasts eleven years longer.',
    'Four people with brushes start at five in the morning. The sand comes back up in spring, and we use it again. Some of what is under your feet is from 2019.',
  ),
  story(
    'new-year',
    '2026-01-02',
    'Timetable',
    mila,
    'ferry',
    'The first ship of the year had nine people on board',
    'And they all knew each other by the time it arrived.',
    'It left at 07:20 on New Year’s Day, as it has done since 1954. The captain came down and shook hands with everybody, and that took four minutes. We put it in the timetable for next year.',
  ),
];

/** Stories about the same thing first, and then the ones that came before it. */
export function storiesAfter(read: Story, count: number): Story[] {
  const index = stories.indexOf(read);
  const older = [...stories.slice(index + 1), ...stories.slice(0, index)];
  const [next, ...others] = older;
  const alike = others.toSorted((a, b) => Number(b.topic === read.topic) - Number(a.topic === read.topic));
  return next ? [next, ...alike].slice(0, count) : [];
}
