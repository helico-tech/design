import { Button, Field, FormSection, Select, Stack, Text, TextField } from '@helico-tech/ui';
import { Panel, Specimen } from '../../kit/matrix';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];

export default function FormSectionKit(): React.ReactElement {
  return (
    <>
      <Panel title="Complete">
        <Specimen width={720}>
          <FormSection
            title="Ship"
            description="Passengers see these details on their ticket."
            footer={
              <Stack direction="row" gap="sm" justify="end">
                <Button>Reset</Button>
                <Button variant="primary">Save</Button>
              </Stack>
            }
          >
            <Field label="Name" required>
              <TextField defaultValue="Meridiaan" />
            </Field>
            <Field label="Home port" description="Where the ship stays at night.">
              <Select items={ports} defaultValue="veldhaven" />
            </Field>
            <Field label="Call sign" error="A call sign has four to seven letters and digits.">
              <TextField defaultValue="PH" />
            </Field>
          </FormSection>
        </Specimen>
      </Panel>
      <Panel title="Title and one row">
        <Specimen width={480}>
          <FormSection title="Notices">
            <Field label="Send to">
              <TextField type="email" defaultValue="harbour@veldhaven.example" />
            </Field>
          </FormSection>
        </Specimen>
        <Specimen width={320}>
          <FormSection title="Without fields" footer={<Button tone="danger">Remove ship</Button>}>
            <Text>Removing a ship also removes its timetable.</Text>
          </FormSection>
        </Specimen>
      </Panel>
    </>
  );
}
