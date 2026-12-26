import { Field, Select, Stack, TextField } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];

export default function FieldKit(): React.ReactElement {
  return (
    <>
      <Matrix
        title="Orientation and states"
        rows={['plain', 'required', 'with help', 'with error', 'disabled', 'select']}
        columns={['vertical', 'horizontal']}
      >
        {(state, orientation) => (
          <Specimen width={320}>
            <Field
              label={state === 'select' ? 'Home port' : 'Ship'}
              orientation={orientation}
              required={state === 'required'}
              disabled={state === 'disabled'}
              description={state === 'with help' ? 'As painted on the bow.' : undefined}
              error={state === 'with error' ? 'There is already a ship with this name. Choose another one.' : undefined}
            >
              {state === 'select' ? (
                <Select items={ports} defaultValue="veldhaven" />
              ) : (
                <TextField defaultValue="Meridiaan" />
              )}
            </Field>
          </Specimen>
        )}
      </Matrix>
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
      </Panel>
      <Panel title="Without a visible label" note="`cell` and `chip` still give the label to screen readers.">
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
      </Panel>
    </>
  );
}
