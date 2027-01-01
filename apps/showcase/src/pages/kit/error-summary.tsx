import { Button, Collapsible, ErrorSummary, Field, Form, Select, Stack, TextField } from '@helico-tech/ui';
import { ForceLook, Panel, Specimen } from '../../kit/matrix';
import { PressOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';
import { TypeOnce } from '../../kit/type';
import { useSpecimenWidth } from './specimen-width';

const quays = [
  { value: '1', label: 'Quay 1' },
  { value: '7', label: 'Quay 7' },
];
const errors = [
  { field: 'kit-ship', label: 'Ship', message: 'Give the name of the ship.' },
  { field: 'kit-time', label: 'Arrival', message: 'This day is in the past.' },
  { message: 'The harbour office is closed on that day.' },
];

function Booking(): React.ReactElement {
  return (
    <Form onFormSubmit={() => undefined}>
      <Stack>
        <ErrorSummary />
        <Field label="Ship" name="ship" required>
          <TextField />
        </Field>
        <Field label="Quay" name="quay" required>
          <Select items={quays} placeholder="Choose a quay" />
        </Field>
        <Collapsible title="More about the cargo">
          <Field label="Weight in tonnes" name="weight" required>
            <TextField />
          </Field>
        </Collapsible>
        <Button type="submit">Book</Button>
      </Stack>
    </Form>
  );
}

export default function ErrorSummaryKit(): React.ReactElement {
  const width = useSpecimenWidth(480);
  return (
    <>
      <Panel
        title="Real use"
        note="Send the form as it is. Each link goes to its field, also in the part that is closed, and an answer that is right gets a mark."
      >
        <Specimen width={width}>
          <Booking />
        </Specimen>
      </Panel>
      <Panel title="With the errors of an app">
        <Specimen width={width}>
          <ErrorSummary errors={errors} title="The booking did not go out" />
        </Specimen>
        <Specimen width={width}>
          <ForceLook slot="error-summary" look="focus">
            <ErrorSummary errors={errors.slice(0, 1)} />
          </ForceLook>
        </Specimen>
        {/* In an app only a submit brings the focus to it. Here Tab does too, to see the real ring. */}
        <Specimen width={width}>
          <ErrorSummary errors={errors.slice(0, 1)} title="Tab brings you here" tabIndex={0} />
        </Specimen>
      </Panel>
      <Panel title="On the way">
        <Scene id="error-summary/sent" height={720} />
        <Scene id="error-summary/repaired" height={720} />
      </Panel>
    </>
  );
}

function Sent(): React.ReactElement {
  const width = useSpecimenWidth(480);
  return (
    <Specimen width={width}>
      <PressOnce name="Book">
        <Booking />
      </PressOnce>
    </Specimen>
  );
}

export const scenes = {
  sent: Sent,
  repaired: () => (
    <TypeOnce slot="text-field-input" text="Mette Rask">
      <Sent />
    </TypeOnce>
  ),
};
