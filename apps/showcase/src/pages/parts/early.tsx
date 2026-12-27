import {
  Banner,
  CodeBlock,
  DescriptionList,
  HoverCard,
  Image,
  InfoTip,
  Link,
  Prose,
  type SiteHeading,
  Stack,
  Text,
} from '@helico-tech/ui';
import type * as React from 'react';
import { pictureSize } from '../../data/stories';
import { followLink } from '../../settings';
import { addressOfApp } from './account';

export const headings: readonly SiteHeading[] = [
  { id: 'morning', label: 'Thursday, before the sun' },
  { id: 'water', label: 'What the wind does to water' },
  { id: 'six-metres', label: 'Six metres, and no less', level: 3 },
  { id: 'the-sum', label: 'The sum', level: 3 },
  { id: 'eleven-cars', label: 'The eleven cars' },
  { id: 'question', label: 'The question on the quay' },
  { id: 'from-now-on', label: 'What we do from now on' },
  { id: 'cost', label: 'What that costs', level: 3 },
  { id: 'notes', label: 'Notes' },
];

const at = (name: string): string => `${import.meta.env.BASE_URL}pictures/${name}.svg`;

/** The mark in the text. It leads to the note, and the note leads back. */
function Note({ of }: { of: number }): React.ReactElement {
  return (
    <>
      {/* Joins it to the word before it, so that no line begins with the mark. */}
      {'\u2060'}
      <sup>
        <a id={`from-${of}`} href={`#note-${of}`} aria-label={`Note ${of}`}>
          {of}
        </a>
      </sup>
    </>
  );
}

const notes: readonly string[] = [
  'All times are those of Veldhaven. The clocks of the ship and of the harbour office were 40 seconds apart that morning. We used those of the ship.',
  'The gauge at Skarholm sends the depth at the end of the pier every ten minutes. It is right to about four centimetres, and we never count on more than ten.',
  'The highest gust on that crossing was 24 metres a second, at 07:58. That is force 9. We do not leave the quay at 9, but we do go on when it starts on the way.',
  'With the wind behind it the same ship needs 88 minutes. On a quiet summer morning it can be done in 84, and then we wait outside, because the berth is not free yet.',
  'Since 2019 a booking asks for a phone number “in case something changes”. We checked: 71 of the 73 numbers for that crossing were right.',
  'We asked the people who were there if we could tell this. Two of them said no, so their part is not in it.',
];

const hours: readonly (readonly [time: string, expected: string, measured: string, gusts: string])[] = [
  ['06:00', '7.3', '7.2', '13'],
  ['07:00', '7.0', '6.7', '17'],
  ['08:00', '6.6', '6.2', '24'],
  ['08:30', '6.5', '6.1', '22'],
  ['09:00', '6.4', '5.8', '23'],
  ['10:00', '6.2', '5.4', '25'],
  ['12:00', '6.6', '5.9', '19'],
  ['13:00', '7.0', '6.6', '14'],
];

const gauge = `$ tide --port skarholm --from 06:00 --with-wind
06:00   7.2 m   falling
07:00   6.7 m   falling fast
08:00   6.2 m   falling fast
08:40   6.0 m   LIMIT for Meridiaan
10:00   5.4 m   lowest, 0.8 m under the table
12:20   6.0 m   rising`;

const sum = `// The last minute with water under the ship at the other side.
function latestDeparture(ship: Ship, port: Port, wind: Wind) {
  const limit = ship.draught + 0.6; // metres
  const last = port.depths.findLast((one) => one.metres >= limit);
  if (!last) return 'stay';
  return last.time - ship.crossing(port, wind); // 08:40 - 1:42
}`;

const log =
  '06:38:12 bridge=meridiaan officer=achterberg event=departure.moved from=07:10 to=06:51 reason=water-skarholm limit=6.0 expected=08:33 on-board=449 booked=486 missing=37 cars-missing=11 told-passengers=no asked-by=harbour-office';

/** The one long story: written by hand, as Markdown would give it, with a few components in it. */
export function Early(): React.ReactElement {
  return (
    <Prose size="lg">
      <p>
        On Thursday 17 December the Meridiaan left for Skarholm at 06:51. It should have left at 07:10. Nothing was
        broken, nobody made a mistake with the clock, and the 449 people on board arrived safely and even a little
        early. Another 37 people stood at the barrier with a ticket in their hand and saw it go.
      </p>
      <p>
        They were not late. We were early, and that is worse: somebody who comes too late knows why.
        <Note of={1} /> This is what happened, what we could have done, and what will be different the next time.
        Because there will be a next time.
      </p>

      <h2 id="morning">Thursday, before the sun</h2>
      <p>
        Ines Achterberg comes on board at 05:40, as she does on every morning that she sails. She is the captain of the{' '}
        <HoverCard
          trigger={
            <Link href={addressOfApp('fleet', { ship: 'meridiaan' })} onClick={followLink}>
              Meridiaan
            </Link>
          }
        >
          <Stack gap="sm">
            <Text variant="heading" render={<p />}>
              Meridiaan
            </Text>
            <DescriptionList
              items={[
                { label: 'Kind', value: 'Car ferry' },
                { label: 'Passengers', value: '900' },
                { label: 'Cars', value: '118' },
                { label: 'Needs', value: '5.4 m of water' },
              ]}
            />
          </Stack>
        </HoverCard>
        , the largest ship that we have, and she has a habit that her crew likes to make jokes about: before she takes
        off her coat, she looks at the water in the other harbour.
      </p>
      <p>
        At Skarholm there is a pole with a gauge on it. It has sent the depth of the water to our office every ten
        minutes since 2008, and most of the time nobody reads it, because the sea keeps to its timetable better than we
        do.
        <Note of={2} /> That morning it did not. It was already ten centimetres lower than the table said, and the wind
        had only just begun.
      </p>
      <p>
        At five past six she called the harbour office. Joris Veenstra had the night shift, and he remembers the call
        because she did not say good morning. She said: “How long have I got?”
      </p>
      <Image
        src={at('bridge')}
        alt="The bow and the horizon through the windows of the bridge, with the wheel and two screens in front of them"
        caption="The bridge of the Meridiaan on a better morning. The screen on the right shows the depth at the other side."
        {...pictureSize}
      />

      <h2 id="water">What the wind does to water</h2>
      <p>
        We learn at school that the moon makes the tide. That is true, and in the northern strait it is only half of it.
        The other half is the wind. When it blows from the north for some hours, it pushes the water out of the harbour
        of Skarholm like a hand that wipes a table. The moon still does its work, but there is less water to do it with.
      </p>
      <p>
        On a normal winter day the difference is a few centimetres. On Thursday it was 80. You do not see that from the
        quay. The boats lie a bit lower, there is a dark line on the wall, and a rope that was tight hangs in a curve.
      </p>

      <h3 id="six-metres">Six metres, and no less</h3>
      <p>
        With people, cars and fuel in it, the Meridiaan lies 5.4 metres deep. That is its draught
        <InfoTip label="Draught">
          How far a ship reaches under the water. It changes with what is on board: 60 cars more, and the Meridiaan lies
          four centimetres deeper.
        </InfoTip>
        . Under that we want at least 60 centimetres of water. It sounds like a lot. But a ship that slows down in a
        shallow harbour sinks a little deeper, a wave lifts it and puts it down again, and on the bottom at Skarholm
        lies a layer of stones that a storm likes to move.
      </p>
      <p>So the number is six metres. Not almost six. This is how the morning went, hour by hour:</p>
      <table>
        <caption>Water at the pier of Skarholm on 17 December</caption>
        <thead>
          <tr>
            <th scope="col">Time</th>
            <th scope="col">In the table</th>
            <th scope="col">Measured</th>
            <th scope="col">Gusts</th>
          </tr>
        </thead>
        <tbody>
          {hours.map(([time, expected, measured, gusts]) => (
            <tr key={time}>
              <th scope="row">{time}</th>
              <td>{expected} m</td>
              <td>{measured < '6.0' ? <strong>{measured} m</strong> : `${measured} m`}</td>
              <td>{gusts} m/s</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        The thick numbers are hours in which the Meridiaan cannot come in. In the timetable they do not exist. According
        to the table the pier had enough water all day.
      </p>

      <h3 id="the-sum">The sum</h3>
      <p>
        At 06:20 the office put the wind in the program that we use for this. It is not a clever program. It knows how
        deep each ship lies, how long each crossing takes against the wind, and how much water the wind has already
        taken away. This is what it said:
      </p>
      <CodeBlock title="Harbour office, 06:20" code={gauge} />
      <p>
        Look at the line that says LIMIT. After 08:40 the door was closed. Skarholm is 95 minutes away, and with the
        wind from ahead it is 102.
        <Note of={3} /> A ship that leaves at 07:10 arrives at 08:52, twelve minutes after the last safe one, and then
        it has to turn round and wait outside.
        <Note of={4} /> For the water to come back. Until twenty past twelve. In waves of four metres, with 486 people
        on board, some of them with a doctor waiting for them and most of them with a stomach.
      </p>
      <p>The whole rule is six lines long. We print it here, because three people asked how a computer decides this:</p>
      <CodeBlock title="departure.ts" code={sum} />
      <p>
        It does not decide. It says 06:58, and somebody has to pick up a phone. Achterberg wanted some minutes more for
        the harbour mouth, where it is worst, and at 06:38 she chose 06:51.
      </p>
      <Image
        src={at('chart')}
        alt="A sea chart. A dashed line runs from Veldhaven, round an island, to Skarholm"
        caption="From Veldhaven to Skarholm. In a north wind the way round the island is four miles longer, and the only one that is comfortable."
        {...pictureSize}
      />

      <h2 id="eleven-cars">The eleven cars</h2>
      <p>
        On your ticket it says that you must be at the barrier ten minutes before we leave. For the 07:10 that is seven
        o’clock. The first of the eleven cars came round the corner of the harbour road at 06:52. The last one came at
        06:59, with a minute to spare. In between came a plumber with a boiler for a house without heating, a couple
        with a cello, and a father with two sons who had a swimming match at eleven.
      </p>
      <p>
        They saw an empty quay and the lights of a ship that turned round behind the pier. The screen above the barrier
        still said <em>07:10 Skarholm, on time</em>. It said that until 07:14, because the screen follows the timetable,
        and in the timetable the ship had not left yet.
      </p>
      <p>
        The next ship to Skarholm could go at 15:20, when there was water again. Of the 37 people 31 took it. The boiler
        was in by the evening. The swimming match was won by other boys.
      </p>
      <Banner tone="info" title="Were you one of the 37?">
        You have had your money back, and a letter. If one of them did not come, call the harbour office. We also pay
        for the hotel, the taxi or the day off that you needed.
      </Banner>

      <h2 id="question">The question on the quay</h2>
      <p>
        On Friday we sat round a table with everybody who had been there. It took twenty minutes to agree about the
        water. Leaving at 06:51 was right, and we would do it again. Then Joris said what the rest of the morning was
        about. He said: “I had their phone numbers.”
        <Note of={5} />
      </p>
      <p>
        Between the choice at 06:38 and the ropes at 06:51 there were thirteen minutes. There were eleven cars that had
        not come yet. The numbers were on his screen, in a list, next to the names. He had thought of it. But there is
        no line about it in the rules for a ship that leaves early, there was a storm, and he did not want to do
        something that nobody had asked him to do. So he asked the bridge: do we tell them?
      </p>
      <p>
        On the bridge they heard the question. They were busy with a bow door, a wind of force 8 and a truck that stood
        across two lanes. Nobody said no. Nobody said anything. In the log it looks like this:
      </p>
      <CodeBlock title="Log of the ship, one line" code={log} />
      <p>
        <code>told-passengers=no</code>. There is a field for it. We had thought of this once, years ago, and then we
        filled in “no” and went on.
      </p>
      <blockquote>
        <p>You do not leave early. You leave in time, and you tell people why before they have to ask.</p>
        <footer>Ines Achterberg, captain of the Meridiaan</footer>
      </blockquote>
      <p>
        She said that on Friday, about herself. We have hung it above the desk in the office, on the place where the
        price list used to be.
      </p>

      <h2 id="from-now-on">What we do from now on</h2>
      <p>
        We have looked at eleven winters. A ship of ours has left early six times, and each time we were sure that it
        was the last. From 4 January there are rules for it, and these are all of them:
      </p>
      <ol>
        <li>
          <strong>We say it the evening before.</strong> When the wind can take the water away, everybody with a ticket
          gets a message before nine o’clock: this ship may leave up to twenty minutes early, and we will know at five.
        </li>
        <li>
          <strong>We call.</strong> When a ship leaves early, the office calls every booking that is not on board yet.
          The ropes stay on until the last call is made, or until the captain says that the water does not allow it. She
          has to say it out loud.
        </li>
        <li>
          <strong>Never more than twenty minutes.</strong> If the sum says that it must be earlier than that, we do not
          sail, and you can stay in bed.
        </li>
        <li>
          <strong>The screen tells the truth.</strong> It now follows the ship and not the timetable. That was one
          afternoon of work. It had been on a list since 2021.
        </li>
      </ol>
      <Image
        src={at('harbour')}
        alt="Coloured houses along the quay of Skarholm, and a ferry with a red hull"
        caption="Skarholm at high water. The dark line on the quay is where the water stood on the 17th."
        {...pictureSize}
      />

      <h3 id="cost">What that costs</h3>
      <p>
        The tickets, eleven taxis, four rooms, a lost day of a plumber and one new pair of swimming goggles came to{' '}
        <strong>€6,840</strong>. Eleven phone calls cost nothing. Eleven winters without a rule cost us 37 people who
        look at the clock on the quay and are not sure any more that it is for them.
      </p>
      <p>
        That is the part that takes longest to pay back. A timetable is a promise in very small letters. You arrange a
        day around it, and a day has other people in it. We may break that promise when the sea asks for it. But then we
        have to be the ones who call.
        <Note of={6} />
      </p>

      <hr />
      <h2 id="notes">Notes</h2>
      <ol>
        {notes.map((note, index) => (
          <li key={note} id={`note-${index + 1}`}>
            {note}{' '}
            <a href={`#from-${index + 1}`} aria-label={`Back to the text of note ${index + 1}`}>
              {'↩\u{FE0E}'}
            </a>
          </li>
        ))}
      </ol>
    </Prose>
  );
}
