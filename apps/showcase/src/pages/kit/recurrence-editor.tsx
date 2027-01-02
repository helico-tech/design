import { Field } from '@helico-tech/ui';
import { RecurrenceEditor } from '@helico-tech/ui/date';
import { Panel, Specimen } from '../../kit/matrix';

const now = '2026-03-29T09:41';
const start = '2026-03-31';

export default function RecurrenceEditorKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Specimen width={320}>
          <Field label="Maintenance of the ramp">
            <RecurrenceEditor
              start={start}
              now={now}
              defaultValue="FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH;UNTIL=20260529"
            />
          </Field>
        </Specimen>
      </Panel>
      <Panel title="The other kinds">
        <Specimen width={320}>
          <RecurrenceEditor aria-label="Never" start={start} now={now} />
        </Specimen>
        <Specimen width={320}>
          <RecurrenceEditor aria-label="Month" start={start} now={now} defaultValue="FREQ=MONTHLY;BYDAY=-1TU" />
        </Specimen>
        <Specimen width={320}>
          <RecurrenceEditor aria-label="Year" start={start} now={now} defaultValue="FREQ=YEARLY;COUNT=5" />
        </Specimen>
      </Panel>
      <Panel title="What it does not know" note="It stays in the rule until people take it out.">
        <Specimen width={320}>
          <RecurrenceEditor
            aria-label="More"
            start={start}
            now={now}
            defaultValue="FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1"
          />
        </Specimen>
        <Specimen width={320}>
          <RecurrenceEditor aria-label="Hours" start={start} now={now} defaultValue="FREQ=HOURLY;INTERVAL=6" />
        </Specimen>
      </Panel>
      <Panel title="Off, and on a narrow place">
        <Specimen width={320}>
          <RecurrenceEditor aria-label="Off" disabled start={start} now={now} defaultValue="FREQ=WEEKLY;BYDAY=TU" />
        </Specimen>
        <Specimen width={240}>
          <RecurrenceEditor aria-label="Narrow" start={start} now={now} defaultValue="FREQ=WEEKLY;BYDAY=TU" />
        </Specimen>
      </Panel>
    </>
  );
}
