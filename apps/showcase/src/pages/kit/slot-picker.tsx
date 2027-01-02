import { Button, EmptyState, Field } from '@helico-tech/ui';
import { type Slot, SlotPicker } from '@helico-tech/ui/date';
import * as React from 'react';
import { Panel, Specimen } from '../../kit/matrix';

const now = '2026-03-27T09:41';
const slots: Slot[] = [
  ...['09:00', '09:30', '10:00', '11:30', '13:00', '13:30'].map((time) => ({ start: `2026-03-30T${time}` })),
  ...['10:00', '15:30'].map((time) => ({ start: `2026-03-31T${time}` })),
];

/** What a server says while people look: one is taken, and one came in. */
function Changing(): React.ReactElement {
  const [isLate, setLate] = React.useState(false);
  React.useEffect(() => {
    const frame = requestAnimationFrame(() => setLate(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const taken = new Set(['2026-03-30T09:30', '2026-03-30T10:00']);
  return (
    <SlotPicker
      aria-label="Changing"
      now={now}
      defaultValue="2026-03-30T10:00"
      slots={
        isLate
          ? [{ start: '2026-03-30T08:30' }, ...slots.map((slot) => ({ ...slot, taken: taken.has(slot.start) }))]
          : slots
      }
    />
  );
}

export default function SlotPickerKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Specimen width={720}>
          <Field label="Inspection of your boat" description="It takes half an hour.">
            <SlotPicker slots={slots} duration={30} now={now} defaultValue="2026-03-30T11:30" />
          </Field>
        </Specimen>
      </Panel>
      <Panel
        title="While people look"
        note="Two are taken, and one of them was chosen. A new one waits behind a button."
      >
        <Specimen width={720}>
          <Changing />
        </Specimen>
      </Panel>
      <Panel title="On its way, nothing free, and off">
        <Specimen width={720}>
          <SlotPicker aria-label="On its way" loading slots={[]} now={now} />
        </Specimen>
        <Specimen width={720}>
          <SlotPicker
            aria-label="Nothing free"
            slots={[]}
            now={now}
            empty={
              <EmptyState size="sm" title="Nothing free in March" actions={<Button>Call the harbour</Button>}>
                From April there are more times.
              </EmptyState>
            }
          />
        </Specimen>
        <Specimen width={720}>
          <SlotPicker aria-label="Off" disabled slots={slots} now={now} defaultValue="2026-03-30T13:00" />
        </Specimen>
      </Panel>
      <Panel title="Chosen in another month" note="The list is about one month, and the chosen time stays.">
        <Specimen width={720}>
          <SlotPicker aria-label="Elsewhere" slots={slots} now={now} defaultValue="2026-04-14T10:00" />
        </Specimen>
      </Panel>
      <Panel title="On a narrow place">
        <Specimen width={320}>
          <SlotPicker aria-label="Narrow" slots={slots} now={now} />
        </Specimen>
      </Panel>
    </>
  );
}
