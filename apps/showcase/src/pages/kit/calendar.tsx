import { Field } from '@helico-tech/ui';
import { Calendar } from '@helico-tech/ui/date';
import { ForceLook, Matrix, Panel, Specimen } from '../../kit/matrix';

const now = '2026-03-29T09:41';
const marks = [
  { value: '2026-03-12', label: 'Full' },
  { value: '2026-03-17', label: '2 crossings' },
  { value: '2026-03-29', label: '4 crossings' },
];
const looks = ['rest', 'hover', 'active', 'focus'] as const;
const kinds = ['day', 'today', 'selected', 'disabled'] as const;
/** The place of each kind among the days of March. */
const places = { day: 9, today: 28, selected: 16, disabled: 23 } as const;

export default function CalendarKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Specimen width={320}>
          <Field label="Departure" description="There is no crossing on Christmas Day.">
            <Calendar now={now} min="2026-03-02" disabled={['2026-12-25']} defaultValue="2026-03-31" marks={marks} />
          </Field>
        </Specimen>
      </Panel>
      <Matrix
        title="Days"
        note="The 10th, today, the one that is chosen and one that is off."
        rows={kinds}
        columns={looks}
      >
        {(kind, look) => (
          <ForceLook look={look} slot="calendar-day" only={places[kind]}>
            <Calendar
              aria-label={`${kind} ${look}`}
              now={now}
              marks={marks}
              defaultValue="2026-03-17"
              disabled={['2026-03-24']}
            />
          </ForceLook>
        )}
      </Matrix>
      <Panel title="A range" note="Over two months, of one day, and with week numbers.">
        <Calendar
          aria-label="Stay"
          mode="range"
          months={2}
          now={now}
          defaultValue={{ from: '2026-03-18', to: '2026-04-08' }}
        />
        <Calendar
          aria-label="One day"
          mode="range"
          weekNumbers
          now={now}
          defaultValue={{ from: '2026-03-18', to: '2026-03-18' }}
        />
      </Panel>
      <Panel title="Several days, and all of it off">
        <Calendar
          aria-label="Days off"
          mode="multiple"
          now={now}
          defaultValue={['2026-03-10', '2026-03-11', '2026-03-20']}
        />
        <Calendar aria-label="Closed" disabled now={now} defaultValue="2026-03-20" />
      </Panel>
      <Panel title="Months, quarters and years">
        <Calendar aria-label="Month" granularity="month" now={now} defaultValue="2026-05" />
        <Calendar aria-label="Quarter" granularity="quarter" now={now} defaultValue="2026-Q3" />
        <Calendar aria-label="Year" granularity="year" now={now} defaultValue="2024" />
      </Panel>
      <Panel title="On a narrow place">
        <Specimen width={240}>
          <Calendar aria-label="Narrow" now={now} weekNumbers defaultValue="2026-03-17" />
        </Specimen>
      </Panel>
    </>
  );
}
