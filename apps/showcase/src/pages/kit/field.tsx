import {
  Button,
  Checkbox,
  CheckboxGroup,
  Field,
  RadioGroup,
  Select,
  Slider,
  Stack,
  Switch,
  TextField,
} from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];

const states = ['plain', 'required', 'with help', 'with error', 'disabled'] as const;
const controls = ['Select', 'Checkbox', 'Switch', 'Slider', 'RadioGroup', 'CheckboxGroup'] as const;

const content: Record<(typeof controls)[number], { label: string; description: string; control: React.ReactElement }> =
  {
    Select: {
      label: 'Home port',
      description: 'Where the ship stays at night.',
      control: <Select items={ports} defaultValue="veldhaven" />,
    },
    Checkbox: {
      label: 'Papers are complete',
      description: 'The harbour office checks them on arrival.',
      control: <Checkbox defaultChecked />,
    },
    Switch: {
      label: 'Harbour lights',
      description: 'Off between midnight and five.',
      control: <Switch defaultChecked />,
    },
    Slider: {
      label: 'Load',
      description: 'Without the crew and the fuel.',
      control: <Slider defaultValue={40} unit="t" showValue />,
    },
    RadioGroup: {
      label: 'Berth',
      description: 'The harbour office may change it.',
      control: <RadioGroup items={ports} defaultValue="veldhaven" />,
    },
    CheckboxGroup: {
      label: 'Calls at',
      description: 'In the order of the timetable.',
      control: <CheckboxGroup items={ports} defaultValue={['veldhaven']} />,
    },
  };

export default function FieldKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Orientation and states" rows={states} columns={['vertical', 'horizontal']}>
        {(state, orientation) => (
          <Specimen width={320}>
            <Field
              label="Ship"
              orientation={orientation}
              required={state === 'required'}
              disabled={state === 'disabled'}
              description={state === 'with help' ? 'As painted on the bow.' : undefined}
              error={state === 'with error' ? 'There is already a ship with this name. Choose another one.' : undefined}
            >
              <TextField defaultValue="Meridiaan" />
            </Field>
          </Specimen>
        )}
      </Matrix>
      <Matrix
        title="Other controls"
        note="A single box stands before its name, and a single switch after it."
        rows={controls}
        columns={['vertical', 'horizontal']}
      >
        {(name, orientation) => (
          <Specimen width={320}>
            <Field label={content[name].label} description={content[name].description} orientation={orientation}>
              {content[name].control}
            </Field>
          </Specimen>
        )}
      </Matrix>
      <Panel title="A box and a switch with an error, and disabled">
        <Specimen width={320}>
          <Stack>
            <Field label="Papers are complete" required error="Without papers the ship may not leave.">
              <Checkbox />
            </Field>
            <Field label="Harbour lights" error="Not saved. Try again.">
              <Switch />
            </Field>
          </Stack>
        </Specimen>
        <Specimen width={320}>
          <Stack>
            <Field label="Papers are complete" description="Only the harbour office can change this." disabled>
              <Checkbox defaultChecked />
            </Field>
            <Field label="Harbour lights" disabled>
              <Switch defaultChecked />
            </Field>
          </Stack>
        </Specimen>
      </Panel>
      <Panel title="Long words" note="A word without a place to break may not make the field wider.">
        <Specimen width={240}>
          <Field
            label="Donaudampfschifffahrtsgesellschaftskapitän"
            description="Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz"
            error="Kraftfahrzeughaftpflichtversicherungsunternehmen"
          >
            <TextField defaultValue="Donaudampfschifffahrtsgesellschaftskapitän" />
          </Field>
        </Specimen>
        <Specimen width={240}>
          <Field label="I have read the rules of the harbour and I will follow them on every quay">
            <Checkbox defaultChecked />
          </Field>
        </Specimen>
        <Specimen width={240}>
          <Field label="Keep the lights on when a ship is still on its way to the quay">
            <Switch defaultChecked />
          </Field>
        </Specimen>
      </Panel>
      <Panel title="Without a visible label" note="Screen readers still hear it.">
        <Specimen width={240}>
          <Stack>
            <Field label="Ship" appearance="cell">
              <TextField defaultValue="Meridiaan" />
            </Field>
            <Field label="Home port" appearance="chip">
              <Select items={ports} defaultValue="sundholm" />
            </Field>
          </Stack>
        </Specimen>
        <Specimen width={240}>
          <Stack>
            <Field label="Ship" appearance="plain" description="Click to change the name.">
              <TextField defaultValue="Meridiaan" />
            </Field>
            <Field label="Call sign" appearance="plain" error="Four to seven letters and digits.">
              <TextField defaultValue="PH" />
            </Field>
            <Button size="sm">Save</Button>
          </Stack>
        </Specimen>
      </Panel>
    </>
  );
}
