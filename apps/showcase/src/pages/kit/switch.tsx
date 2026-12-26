import { Button, Field, FormSection, Select, Stack, Switch, TextField } from '@helico-tech/ui';
import { lookOf, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

export default function SwitchKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Value and state" rows={['off', 'on']} columns={[...looks, 'invalid', 'read-only', 'disabled']}>
        {(value, state) => (
          <Switch
            aria-label={`${value} ${state}`}
            defaultChecked={value === 'on'}
            data-look={lookOf(state)}
            invalid={state === 'invalid'}
            readOnly={state === 'read-only'}
            disabled={state === 'disabled'}
          />
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['md', 'sm']} columns={['off', 'on', 'disabled']}>
        {(size, value) => (
          <Switch size={size} label="Night boats" defaultChecked={value !== 'off'} disabled={value === 'disabled'} />
        )}
      </Matrix>
      <Panel title="With words" note="A click anywhere on the words counts.">
        <Specimen width={320}>
          <Stack>
            <Switch label="Night crossings" description="From ten in the evening." defaultChecked />
            <Switch label="Open the second ramp" description="The harbour master has to be there." invalid />
            <Switch label="Winter timetable" description="Starts on the first of November." disabled />
          </Stack>
        </Specimen>
        <Specimen width={240}>
          <Switch
            label="Tell the crew when a lorry is heavier than its papers say"
            description="They get a message at the weighbridge, before it drives on board."
          />
        </Specimen>
      </Panel>
      <Panel title="Beside other controls">
        <Stack direction="row" align="baseline" wrap>
          <Switch label="Live" defaultChecked />
          <Specimen width={160}>
            <TextField aria-label="Name" defaultValue="Ines" />
          </Specimen>
          <Specimen width={160}>
            <Select aria-label="Port" items={[{ value: 'sundholm', label: 'Sundholm' }]} defaultValue="sundholm" />
          </Specimen>
          <Button>Book</Button>
        </Stack>
      </Panel>
      <Panel title="In a list of settings" note="All controls end on one line.">
        <Specimen width={480}>
          <FormSection title="Harbour">
            <Field label="Night crossings" description="From ten in the evening to six in the morning.">
              <Switch defaultChecked />
            </Field>
            <Field label="Second ramp">
              <Switch />
            </Field>
            <Field label="Home port">
              <Select items={[{ value: 'sundholm', label: 'Sundholm' }]} defaultValue="sundholm" />
            </Field>
            <Field label="Name on the sign">
              <TextField defaultValue="Sundholm" />
            </Field>
          </FormSection>
        </Specimen>
        <Specimen width={320}>
          <Field label="Night crossings" description="From ten in the evening.">
            <Switch />
          </Field>
        </Specimen>
      </Panel>
    </>
  );
}
