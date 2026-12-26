import { AppShell, Button, Field, FormSection, Select, Stack, Text, TextField } from '@helico-tech/ui';
import { Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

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
      <Panel title="A long form" note="In an app frame. A design may join the fields of a long form.">
        <Scene id="form-section/long" height={720} />
        <Scene id="form-section/long" height={720} width={390} />
      </Panel>
    </>
  );
}

export const scenes = {
  long: () => (
    <AppShell product={{ name: 'Veldhaven Ferries' }} title="Meridiaan" content="page">
      <Stack gap="xl">
        <FormSection title="Ship" description="Passengers see these details on their ticket.">
          <Field label="Name">
            <TextField defaultValue="Meridiaan" />
          </Field>
          <Field label="Home port">
            <Select items={ports} defaultValue="veldhaven" />
          </Field>
          <Field label="Passengers" description="As on the safety certificate.">
            <TextField defaultValue="640" data-look="focus" />
          </Field>
          <Field label="Draught" error="Enter metres, for example 4.2.">
            <TextField defaultValue="4,2 m" />
          </Field>
          <Field label="Winter port" disabled>
            <Select items={ports} defaultValue="sundholm" />
          </Field>
        </FormSection>
        <FormSection
          title="Crew"
          footer={
            <Stack direction="row" gap="sm" justify="end">
              <Button>Reset</Button>
              <Button variant="primary">Save</Button>
            </Stack>
          }
        >
          <Field label="Captain" required>
            <TextField defaultValue="Sofie Lindqvist-Børgesen" />
          </Field>
          <Field label="Engineer">
            <TextField defaultValue="Bram Oosterling" />
          </Field>
        </FormSection>
      </Stack>
    </AppShell>
  ),
};
