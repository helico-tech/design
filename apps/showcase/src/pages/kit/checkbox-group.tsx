import { CheckboxGroup, type ChoiceOption, Field, Stack } from '@helico-tech/ui';
import { Bell, Mail, MessageSquare } from 'lucide-react';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

const ways: ChoiceOption[] = [
  { value: 'mail', label: 'Mail' },
  { value: 'text', label: 'Text message' },
  { value: 'post', label: 'Post', disabled: true },
];

const alerts: ChoiceOption[] = [
  {
    value: 'late',
    label: 'A crossing is late',
    description: 'As soon as it is more than ten minutes.',
    icon: <Bell />,
  },
  { value: 'full', label: 'A deck is full', description: 'So that lorries can be sent on.', icon: <Mail /> },
  { value: 'wind', label: 'Storm', description: 'From wind force eight.', icon: <MessageSquare />, disabled: true },
];

const plain = alerts.map(({ icon: _icon, ...alert }) => alert);

export default function CheckboxGroupKit(): React.ReactElement {
  return (
    <>
      <Matrix title="List" rows={['vertical', 'horizontal']} columns={['simple', 'with select all']}>
        {(orientation, kind) => (
          <CheckboxGroup
            aria-label={`${orientation} ${kind}`}
            orientation={orientation}
            items={ways}
            selectAll={kind !== 'simple'}
            defaultValue={['mail']}
          />
        )}
      </Matrix>
      <Matrix title="States" rows={['list', 'card']} columns={['invalid', 'read-only', 'disabled']}>
        {(appearance, state) => (
          <CheckboxGroup
            aria-label={`${appearance} ${state}`}
            appearance={appearance}
            items={ways}
            selectAll="Every way"
            defaultValue={['text']}
            invalid={state === 'invalid'}
            readOnly={state === 'read-only'}
            disabled={state === 'disabled'}
          />
        )}
      </Matrix>
      <Panel title="Cards" note="A click anywhere on a card counts.">
        <Specimen width={320}>
          <CheckboxGroup aria-label="Alerts" appearance="card" items={alerts} selectAll defaultValue={['late']} />
        </Specimen>
        <Specimen width={480}>
          <CheckboxGroup
            aria-label="Alerts in a row"
            appearance="card"
            orientation="horizontal"
            items={plain}
            defaultValue={['late']}
          />
        </Specimen>
      </Panel>
      <Matrix title="Card and pointer" rows={['off', 'on']} columns={looks}>
        {(value, look) => (
          <ForceLook look={look} slot="checkbox">
            <CheckboxGroup
              aria-label={`${value} ${look}`}
              appearance="card"
              items={[{ value: 'on', label: 'Mail' }]}
              defaultValue={value === 'on' ? ['on'] : []}
            />
          </ForceLook>
        )}
      </Matrix>
      <Panel title="Small, and in a field">
        <Stack direction="row" gap="2xl" wrap>
          <CheckboxGroup aria-label="Small" size="sm" items={ways} selectAll defaultValue={['mail', 'text']} />
          <Field label="Ways to hear from us" description="Choose at least one." required>
            <CheckboxGroup items={ways} />
          </Field>
        </Stack>
      </Panel>
    </>
  );
}
