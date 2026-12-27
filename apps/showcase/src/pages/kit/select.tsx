import { Select, type SelectGroup, type SelectOption, Stack } from '@helico-tech/ui';
import { Anchor } from 'lucide-react';
import { lookOf, looks, Matrix, Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const ports: SelectOption[] = [
  { value: 'veldhaven', label: 'Veldhaven', icon: <Anchor /> },
  { value: 'sundholm', label: 'Sundholm' },
  { value: 'oosterbaai', label: 'Oosterbaai' },
  { value: 'krakvik', label: 'Kråkvik', disabled: true },
];

const crews: SelectGroup[] = [
  {
    label: 'Bridge',
    options: [
      { value: 'achterberg', label: 'Ines Achterberg', description: 'Captain, day shift' },
      { value: 'wilk', label: 'Tomasz Wilk', description: 'First officer' },
    ],
  },
  {
    label: 'Engine room',
    options: [
      { value: 'nwosu', label: 'Amara Nwosu', description: 'Chief engineer' },
      { value: 'hoshino', label: 'Yuki Hoshino', disabled: true, description: 'On leave until Monday' },
    ],
  },
];

const minutes: SelectOption[] = Array.from({ length: 48 }, (_, index) => {
  const label = `${String(Math.floor(index / 2)).padStart(2, '0')}:${index % 2 === 0 ? '00' : '30'}`;
  return { value: label, label };
});

const stateGroups = {
  'Appearance and pointer': looks,
  'Appearance and value': ['empty', 'invalid', 'read-only', 'disabled'],
} as const;

export default function SelectKit(): React.ReactElement {
  return (
    <>
      {Object.entries(stateGroups).map(([title, states]) => (
        <Matrix key={title} title={title} rows={['form', 'cell', 'chip', 'plain']} columns={states}>
          {(appearance, state) => (
            <Specimen width={160}>
              <Select
                aria-label={`${appearance} ${state}`}
                items={ports}
                appearance={appearance}
                placeholder="Choose a port"
                defaultValue={state === 'empty' ? undefined : 'sundholm'}
                data-look={lookOf(state)}
                invalid={state === 'invalid'}
                readOnly={state === 'read-only'}
                disabled={state === 'disabled'}
              />
            </Specimen>
          )}
        </Matrix>
      ))}
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['form', 'chip', 'plain']}>
        {(size, appearance) => (
          <Specimen width={160}>
            <Select
              aria-label={`${size} ${appearance}`}
              items={ports}
              size={size}
              appearance={appearance}
              defaultValue="veldhaven"
            />
          </Specimen>
        )}
      </Matrix>
      <Panel title="Open">
        <Scene id="select/ports" height={240} />
        <Scene id="select/groups" height={320} />
        <Scene id="select/long" height={320} />
      </Panel>
    </>
  );
}

function Open({ items, value }: { items: SelectOption[] | SelectGroup[]; value: string }): React.ReactElement {
  return (
    <Stack align="center" justify="center">
      <Specimen width={240}>
        <Select aria-label="Open" items={items} defaultValue={value} defaultOpen />
      </Specimen>
    </Stack>
  );
}

export const scenes = {
  ports: () => <Open items={ports} value="sundholm" />,
  groups: () => <Open items={crews} value="wilk" />,
  long: () => <Open items={minutes} value="11:30" />,
};
