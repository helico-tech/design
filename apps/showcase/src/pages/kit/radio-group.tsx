import { Button, type ChoiceOption, Field, FormSection, RadioGroup, Select, Stack, TextField } from '@helico-tech/ui';
import { Anchor, Ship, Truck } from 'lucide-react';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

const quays: ChoiceOption[] = [
  { value: 'north', label: 'North quay' },
  { value: 'south', label: 'South quay' },
  { value: 'east', label: 'East quay', disabled: true },
];

const fares: ChoiceOption[] = [
  { value: 'day', label: 'Day return', description: 'Back before midnight, on any crossing.', icon: <Ship /> },
  { value: 'freight', label: 'Freight', description: 'For lorries of more than 3.5 tonnes.', icon: <Truck /> },
  { value: 'season', label: 'Season', description: 'Sold out until April.', icon: <Anchor />, disabled: true },
];

const plain = fares.map(({ icon: _icon, ...fare }) => fare);

/** A picture has colours of its own. This one is drawn in the colours of the design, so that it has no colour of a page. */
function Plan({ lanes }: { lanes: number }): React.ReactElement {
  return (
    <svg viewBox="0 0 144 90">
      <g fill="currentColor">
        <rect width="144" height="90" opacity="0.12" />
        <rect x="14" y="16" width="116" height="58" rx="20" opacity="0.18" />
        {Array.from({ length: lanes }, (_, lane) => (
          <rect
            key={lane}
            x="34"
            y={24 + (lane * 42) / lanes}
            width="76"
            height={42 / lanes - 4}
            rx="2"
            opacity="0.6"
          />
        ))}
      </g>
    </svg>
  );
}

const plans: ChoiceOption[] = [
  { value: 'two', label: 'Two lanes', icon: <Plan lanes={2} /> },
  { value: 'three', label: 'Three lanes', icon: <Plan lanes={3} /> },
  { value: 'four', label: 'Four lanes', icon: <Plan lanes={4} /> },
];

export default function RadioGroupKit(): React.ReactElement {
  return (
    <>
      {(['list', 'card'] as const).map((appearance) => (
        <Matrix
          key={appearance}
          title={appearance === 'list' ? 'List and state' : 'Card and state'}
          rows={['off', 'on']}
          columns={[...looks, 'invalid', 'read-only', 'disabled']}
        >
          {(value, state) => (
            <ForceLook look={state} slot="radio-option">
              <RadioGroup
                aria-label={`${appearance} ${value} ${state}`}
                appearance={appearance}
                items={[{ value: 'on', label: 'North' }]}
                defaultValue={value === 'on' ? 'on' : null}
                invalid={state === 'invalid'}
                readOnly={state === 'read-only'}
                disabled={state === 'disabled'}
              />
            </ForceLook>
          )}
        </Matrix>
      ))}
      <Matrix title="Sizes and directions" rows={['md', 'sm']} columns={['vertical', 'horizontal']}>
        {(size, orientation) => (
          <RadioGroup
            aria-label={`${size} ${orientation}`}
            size={size}
            orientation={orientation}
            items={quays}
            defaultValue="north"
          />
        )}
      </Matrix>
      <Panel title="With descriptions">
        <Specimen width={320}>
          <RadioGroup aria-label="Fare" items={plain} defaultValue="day" />
        </Specimen>
        <Specimen width={320}>
          <RadioGroup aria-label="Fare with a drawing" items={fares} defaultValue="day" />
        </Specimen>
      </Panel>
      <Panel title="Cards" note="A click anywhere on a card counts.">
        <Specimen width={320}>
          <RadioGroup aria-label="Fare on cards" appearance="card" items={plain} defaultValue="freight" />
        </Specimen>
        <Specimen width={320}>
          <RadioGroup
            aria-label="Fare on cards with a drawing"
            appearance="card"
            items={fares}
            defaultValue="freight"
          />
        </Specimen>
        <Specimen width={480}>
          <RadioGroup
            aria-label="Plan of the deck"
            appearance="card"
            orientation="horizontal"
            items={plans}
            defaultValue="three"
          />
        </Specimen>
      </Panel>
      <Panel title="Beside other controls">
        <Stack direction="row" align="baseline" wrap>
          <RadioGroup aria-label="Trip" orientation="horizontal" items={quays.slice(0, 2)} defaultValue="north" />
          <Specimen width={160}>
            <TextField aria-label="Name" defaultValue="Ines" />
          </Specimen>
          <Specimen width={160}>
            <Select aria-label="Port" items={[{ value: 'sundholm', label: 'Sundholm' }]} defaultValue="sundholm" />
          </Specimen>
          <Button>Book</Button>
        </Stack>
      </Panel>
      <Panel title="In a field">
        <Specimen width={320}>
          <Field label="Quay" description="The east quay opens in May." required>
            <RadioGroup items={quays} />
          </Field>
        </Specimen>
        <Specimen width={480}>
          <FormSection title="Boarding">
            <Field label="Quay">
              <RadioGroup items={quays} defaultValue="south" />
            </Field>
          </FormSection>
        </Specimen>
      </Panel>
    </>
  );
}
