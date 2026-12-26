import {
  AppShell,
  Button,
  Checkbox,
  CheckboxGroup,
  Field,
  FormSection,
  NumberField,
  RadioGroup,
  SegmentedControl,
  Select,
  Slider,
  Stack,
  Switch,
  Text,
  TextArea,
  TextField,
} from '@helico-tech/ui';
import { Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];
const units = [
  { value: 'metres', label: 'Metres' },
  { value: 'feet', label: 'Feet' },
];

const columns = (
  <FormSection title="Papers" layout="columns" footer={<Button>Save</Button>}>
    <Field label="First name" required>
      <TextField defaultValue="Jet" />
    </Field>
    <Field label="Last name">
      <TextField defaultValue="Brouwer" />
    </Field>
    <Field label="Number of the pass that the harbour office gave to this person">
      <TextField defaultValue="4481" />
    </Field>
    <Field label="Postcode" error="Four digits and two letters.">
      <TextField defaultValue="99" />
    </Field>
    <Field label="Home port" description="Where the ship stays at night.">
      <Select items={ports} defaultValue="veldhaven" />
    </Field>
    <Field label="Crew">
      <NumberField defaultValue={4} min={0} />
    </Field>
    <Field label="Shoe size">
      <TextField defaultValue="41" />
    </Field>
    <Field label="May steer" description="With a licence.">
      <Checkbox defaultChecked />
    </Field>
    <Field label="On board tonight">
      <Switch defaultChecked />
    </Field>
  </FormSection>
);

const signals = [
  { value: 'fog', label: 'Fog horn', description: 'Every two minutes.' },
  { value: 'lights', label: 'Lights on the deck', description: 'From sunset.' },
];

const everyControl = (
  <FormSection title="Departure">
    <Field label="Harbour lights">
      <Switch defaultChecked />
    </Field>
    <Field label="Papers are complete">
      <Checkbox defaultChecked />
    </Field>
    <Field label="Home port">
      <Select items={ports} defaultValue="veldhaven" />
    </Field>
    <Field label="Length">
      <NumberField defaultValue={42} min={0} unit="m" />
    </Field>
    <Field label="Units">
      <SegmentedControl items={units} defaultValue="metres" />
    </Field>
    <Field label="Load" description="Without the crew and the fuel.">
      <Slider defaultValue={40} unit="t" showValue />
    </Field>
    <Field label="Notices">
      <TextField defaultValue="harbour@veldhaven.example" />
    </Field>
    <Field label="Highest speed inside the breakwater" error="At most 12 knots there.">
      <NumberField defaultValue={18} unit="knots" />
    </Field>
    <Field label="Lanes">
      <Checkbox label="Keep one lane free" defaultChecked />
    </Field>
    <Field label="Signals">
      <CheckboxGroup items={signals} defaultValue={['fog']} />
    </Field>
    <Field label="Watch">
      <RadioGroup items={signals} defaultValue="lights" />
    </Field>
    <Field label="Remarks">
      <TextArea defaultValue="Call the harbour office before arrival." />
    </Field>
  </FormSection>
);

export const scenes = {
  phone: (): React.ReactElement => everyControl,
  long: (): React.ReactElement => (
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
      <Panel title="Every kind of control" note="Their ends lie on one line.">
        <Specimen width={720}>{everyControl}</Specimen>
      </Panel>
      <Panel title="As wide as a phone">
        <Scene id="form-section/phone" height={1080} width={390} />
      </Panel>
      <Panel title="Columns" note="As many as fit. Tab goes through them in the order of reading.">
        <Specimen width={720}>{columns}</Specimen>
        <Specimen width={320}>{columns}</Specimen>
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
