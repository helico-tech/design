import {
  Checkbox,
  Field,
  Fieldset,
  type FieldsetProps,
  RadioGroup,
  Select,
  Slider,
  Switch,
  TextField,
} from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];
const berths = [
  { value: 'north', label: 'North quay', description: 'Deep water, no crane.' },
  { value: 'south', label: 'South quay' },
];

const states = ['plain', 'with help', 'with error', 'disabled'] as const;

function stateProps(state: (typeof states)[number]): Partial<FieldsetProps> {
  return {
    description: state === 'with help' ? 'Where the agent sends the papers.' : undefined,
    error: state === 'with error' ? 'This address is not in the harbour. Choose another port.' : undefined,
    disabled: state === 'disabled',
  };
}

export default function FieldsetKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Layout and state" rows={states} columns={['stacked', 'joined']}>
        {(state, layout) => (
          <Specimen width={320}>
            <Fieldset legend="Address" layout={layout} {...stateProps(state)}>
              <Field label="Quay">
                <TextField placeholder="Quay" defaultValue="Kade 14" />
              </Field>
              <Field label="Postcode">
                <TextField placeholder="Postcode" />
              </Field>
              <Field label="Port">
                <Select items={ports} defaultValue="veldhaven" />
              </Field>
            </Fieldset>
          </Specimen>
        )}
      </Matrix>
      <Panel title="A mistake in one field of a joined box">
        <Specimen width={320}>
          <Fieldset legend="Address" layout="joined">
            <Field label="Quay">
              <TextField placeholder="Quay" defaultValue="Kade 14" />
            </Field>
            <Field label="Postcode" error="Four digits and two letters.">
              <TextField placeholder="Postcode" defaultValue="99" />
            </Field>
            <Field label="Country">
              <TextField placeholder="Country" />
            </Field>
          </Fieldset>
        </Specimen>
      </Panel>
      <Panel title="Choices" note="The legend also names a group of options that has no field around it.">
        <Specimen width={320}>
          <Fieldset legend="Berth" description="The harbour office may change it.">
            <RadioGroup items={berths} defaultValue="north" />
          </Fieldset>
        </Specimen>
        <Specimen width={320}>
          <Fieldset legend="On arrival">
            <Checkbox label="Fresh water" defaultChecked />
            <Checkbox label="Shore power" />
          </Fieldset>
        </Specimen>
        <Specimen width={320}>
          <Fieldset legend="Everything in it is off" disabled>
            <Checkbox label="Fresh water" defaultChecked />
            <Switch label="Shore power" defaultChecked />
            <Field label="Load">
              <Slider defaultValue={40} unit="t" showValue />
            </Field>
          </Fieldset>
        </Specimen>
      </Panel>
    </>
  );
}
