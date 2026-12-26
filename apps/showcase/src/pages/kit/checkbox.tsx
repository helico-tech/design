import { Button, Checkbox, CheckboxGroup, Field, FormSection, Select, Stack, TextField } from '@helico-tech/ui';
import { Bell } from 'lucide-react';
import { lookOf, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

const valueOf = (value: string): { defaultChecked: boolean; indeterminate: boolean } => ({
  defaultChecked: value === 'on',
  indeterminate: value === 'mixed',
});

const stateOf = (state: string): { invalid: boolean; readOnly: boolean; disabled: boolean } => ({
  invalid: state === 'invalid',
  readOnly: state === 'read-only',
  disabled: state === 'disabled',
});

export default function CheckboxKit(): React.ReactElement {
  return (
    <>
      <Matrix
        title="Value and state"
        rows={['off', 'on', 'mixed']}
        columns={[...looks, 'invalid', 'read-only', 'disabled']}
      >
        {(value, state) => (
          <Checkbox
            aria-label={`${value} ${state}`}
            data-look={lookOf(state)}
            {...valueOf(value)}
            {...stateOf(state)}
          />
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['md', 'sm']} columns={['off', 'on', 'mixed', 'disabled']}>
        {(size, value) => (
          <Checkbox size={size} label="Lorries" {...valueOf(value === 'disabled' ? 'on' : value)} {...stateOf(value)} />
        )}
      </Matrix>
      <Panel title="With words" note="A click anywhere on the words counts, but a link in them only follows itself.">
        <Specimen width={320}>
          <Stack>
            <Checkbox label="Send a message" description="When a crossing is late." defaultChecked />
            <Checkbox
              label="Accept the rules"
              description={
                <>
                  Read the <a href="#rules">rules for vehicles</a> first.
                </>
              }
              invalid
            />
            <Checkbox label="Use the night fare" description="Only from ten to six." disabled />
            <Checkbox size="sm" label="Show cancelled crossings" description="For the last seven days." />
          </Stack>
        </Specimen>
        <Specimen width={240}>
          <Checkbox
            label="Hold this place until all vehicles of the same booking are on board"
            description="The crew can still let others go first when the weather gets worse or the ship is behind its timetable."
            defaultChecked
          />
        </Specimen>
        <Specimen width={320}>
          <CheckboxGroup
            aria-label="Signals"
            items={[{ value: 'bell', label: 'Ring at the quay', icon: <Bell /> }]}
            defaultValue={['bell']}
          />
        </Specimen>
      </Panel>
      <Panel title="Beside other controls">
        <Stack direction="row" align="baseline" wrap>
          <Checkbox label="Return" defaultChecked />
          <Specimen width={160}>
            <TextField aria-label="Name" defaultValue="Ines" />
          </Specimen>
          <Specimen width={160}>
            <Select aria-label="Port" items={[{ value: 'sundholm', label: 'Sundholm' }]} defaultValue="sundholm" />
          </Specimen>
          <Button>Book</Button>
        </Stack>
      </Panel>
      <Panel title="In a field" note="The label of the field switches the box.">
        <Specimen width={320}>
          <Stack gap="lg">
            <Field label="Stay signed in" description="Only on a computer of your own.">
              <Checkbox />
            </Field>
            <Field label="I have read the rules" error="Accept the rules to go on." required>
              <Checkbox />
            </Field>
          </Stack>
        </Specimen>
        <Specimen width={480}>
          <FormSection title="Boarding">
            <Field label="Weigh every lorry">
              <Checkbox defaultChecked />
            </Field>
            <Field label="Lanes" description="Closed lanes stay on the map.">
              <Checkbox label="Keep one lane free" />
            </Field>
          </FormSection>
        </Specimen>
      </Panel>
    </>
  );
}
