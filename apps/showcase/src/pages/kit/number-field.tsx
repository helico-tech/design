import { Button, Field, FormSection, NumberField, Select, Stack, TextField } from '@helico-tech/ui';
import { MoveHorizontal } from 'lucide-react';
import { euros, percent } from '../../data/formats';
import { ForceLook, lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';

const states = ['empty', 'filled', 'focus', 'invalid', 'read-only', 'disabled'] as const;
const units = [
  { value: 'knots', label: 'knots' },
  { value: 'kmh', label: 'km/h' },
];

export default function NumberFieldKit(): React.ReactElement {
  return (
    <>
      <Matrix
        title="Appearance and state"
        note="Only `form` has buttons by itself. The arrow keys always work, with Shift for ten steps at once."
        rows={['form', 'cell', 'chip', 'plain']}
        columns={states}
      >
        {(appearance, state) => (
          <Specimen width={160}>
            <NumberField
              aria-label={`${appearance} ${state}`}
              appearance={appearance}
              placeholder="0"
              unit="knots"
              defaultValue={state === 'empty' ? undefined : 18}
              data-look={lookOf(state)}
              invalid={state === 'invalid'}
              readOnly={state === 'read-only'}
              disabled={state === 'disabled'}
            />
          </Specimen>
        )}
      </Matrix>
      <Matrix
        title="Buttons"
        note="Tab goes past them: the arrow keys do the same."
        rows={['increase', 'decrease']}
        columns={['rest', 'hover', 'active', 'at the end']}
      >
        {(button, state) => (
          <Specimen width={160}>
            <ForceLook look={state} slot={`number-field-${button}`}>
              <NumberField
                aria-label={`${button} ${state}`}
                defaultValue={18}
                min={state === 'at the end' && button === 'decrease' ? 18 : 0}
                max={state === 'at the end' && button === 'increase' ? 18 : 40}
              />
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['plain number', 'unit', 'no buttons', 'label']}>
        {(size, kind) => (
          <Specimen width={160}>
            <NumberField
              aria-label={`${size} ${kind}`}
              size={size}
              defaultValue={320}
              unit={kind === 'plain number' ? undefined : 'px'}
              stepper={kind === 'no buttons' || kind === 'label' ? false : undefined}
              scrubLabel={kind === 'label' ? 'W' : undefined}
            />
          </Specimen>
        )}
      </Matrix>
      <Panel title="On one line with other controls">
        <Stack direction="row" align="center">
          <Specimen width={160}>
            <NumberField aria-label="Speed" defaultValue={18} />
          </Specimen>
          <Select aria-label="Unit" items={units} defaultValue="knots" />
          <Specimen width={160}>
            <TextField aria-label="Ship" defaultValue="Meridiaan" />
          </Specimen>
          <Button>Send</Button>
        </Stack>
      </Panel>
      <Matrix
        title="A label that people drag"
        note="One step for each pixel. For a panel with many numbers."
        rows={['rest', 'hover', 'dragging', 'read-only', 'disabled']}
        columns={['letter', 'icon', 'chip']}
      >
        {(state, kind) => (
          <Specimen width={160}>
            <ForceLook look={state} slot="number-field-scrub">
              <NumberField
                aria-label={`${state} ${kind}`}
                appearance={kind === 'chip' ? 'chip' : undefined}
                scrubLabel={kind === 'icon' ? <MoveHorizontal /> : 'W'}
                stepper={false}
                defaultValue={320}
                readOnly={state === 'read-only'}
                disabled={state === 'disabled'}
              />
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Panel title="Four in a row">
        <Specimen width={320}>
          <Stack direction="row" gap="sm">
            {['X', 'Y', 'W', 'H'].map((label, index) => (
              <NumberField
                key={label}
                aria-label={label}
                scrubLabel={label}
                stepper={false}
                defaultValue={[24, 1080, 320, 48][index]}
              />
            ))}
          </Stack>
        </Specimen>
      </Panel>
      <Panel
        title="Mixed, sums and other ways of writing"
        note="A phone number, a postcode or the number of a card is a `TextField`: nobody counts with it."
      >
        <Specimen width={240}>
          <Stack>
            <Field
              label="Width"
              description="Three things have different ones. The first change gives all of them one value."
            >
              <NumberField mixed unit="px" />
            </Field>
            <Field label="Load" description="Type 100/3 and press Enter.">
              <NumberField expression defaultValue={33.5} step="any" unit="t" />
            </Field>
          </Stack>
        </Specimen>
        <Specimen width={240}>
          <Stack>
            <Field label="Fare" description="In Dutch, with two decimals.">
              <NumberField locale="nl-NL" format={euros} defaultValue={1249.5} step={0.5} />
            </Field>
            <Field label="Filled" description="A percentage is a part of 1: this is 0.45. One step is one percent.">
              <NumberField format={percent} defaultValue={0.45} min={0} max={1} />
            </Field>
            <Field label="Passengers" error="This ship takes 480 at most.">
              <NumberField defaultValue={612} max={9999} />
            </Field>
          </Stack>
        </Specimen>
      </Panel>
      <Panel title="In a settings section">
        <Specimen width={480}>
          <FormSection title="Harbour">
            <Field label="Speed limit" description="Inside the breakwater.">
              <NumberField defaultValue={8} min={1} max={20} unit="knots" />
            </Field>
            <Field label="Unit">
              <Select items={units} defaultValue="knots" />
            </Field>
            <Field label="Call sign">
              <TextField defaultValue="PHAB" />
            </Field>
            <Field label="Berths" disabled>
              <NumberField defaultValue={12} />
            </Field>
          </FormSection>
        </Specimen>
      </Panel>
    </>
  );
}
