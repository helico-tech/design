import { type ChoiceOption, Combobox, Field, Stack } from '@helico-tech/ui';
import { Anchor, Ship } from 'lucide-react';
import { ForceLook, lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const ports: ChoiceOption[] = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm', description: 'Closed at night' },
  { value: 'skarholm', label: 'Skarholm' },
  { value: 'krakvik', label: 'Kråkvik', disabled: true },
  { value: 'oosterbaai', label: 'Oosterbaai' },
];
const names = ['Meridiaan', 'Noordster', 'Zilvermeeuw', 'Stormvogel', 'Albatros'];
const ships: ChoiceOption[] = Array.from({ length: 5000 }, (_, index) => ({
  value: `ship-${index + 1}`,
  label: `${names[index % names.length] ?? ''} ${index + 1}`,
}));
const groups = [
  { label: 'Ports', options: ports.map((port) => Object.assign({ icon: <Anchor /> }, port)) },
  { label: 'Ships', options: ships.slice(0, 5).map((ship) => Object.assign({ icon: <Ship /> }, ship)) },
];
const states = ['rest', 'hover', 'focus', 'empty', 'invalid', 'read-only', 'disabled'] as const;

export default function ComboboxKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Specimen width={320}>
          <Stack>
            <Field label="Ship" description="One of 5,000">
              <Combobox items={ships} placeholder="Type a name" />
            </Field>
            <Field label="Ports">
              <Combobox multiple creatable items={ports} defaultValue={['veldhaven', 'skarholm']} />
            </Field>
          </Stack>
        </Specimen>
      </Panel>
      <Matrix title="States" rows={['form', 'cell', 'chip', 'plain']} columns={states}>
        {(appearance, state) => (
          <Specimen width={160}>
            <Combobox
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
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['one', 'several']}>
        {(size, column) => (
          <Specimen width={240}>
            {column === 'one' ? (
              <Combobox aria-label={`${size} one`} size={size} items={ports} defaultValue="veldhaven" />
            ) : (
              <Combobox
                aria-label={`${size} several`}
                size={size}
                items={ports}
                multiple
                defaultValue={['veldhaven', 'sundholm', 'oosterbaai']}
              />
            )}
          </Specimen>
        )}
      </Matrix>
      <Matrix title="The buttons in it" rows={['one']} columns={['rest', 'hover', 'active', 'focus']}>
        {(_, look) => (
          <ForceLook look={look} slot="combobox-clear combobox-trigger combobox-chip-remove">
            <Specimen width={240}>
              <Combobox aria-label={`Port ${look}`} items={ports} defaultValue="veldhaven" />
              <Combobox aria-label={`Ports ${look}`} items={ports} multiple defaultValue={['veldhaven']} />
            </Specimen>
          </ForceLook>
        )}
      </Matrix>
      <Panel title="Open">
        <Scene id="combobox/open" height={320} />
        <Scene id="combobox/groups" height={480} />
        <Scene id="combobox/many" height={320} />
        <Scene id="combobox/loading" height={240} />
        <Scene id="combobox/failed" height={240} />
        <Scene id="combobox/none" height={240} />
      </Panel>
    </>
  );
}

function Open(props: Partial<React.ComponentProps<typeof Combobox>>): React.ReactElement {
  return (
    <Specimen width={320}>
      <Combobox aria-label="Open" defaultOpen items={ports} defaultValue="skarholm" {...(props as object)} />
    </Specimen>
  );
}

export const scenes = {
  open: () => <Open />,
  groups: () => <Open items={groups} multiple defaultValue={['veldhaven', 'ship-2']} />,
  many: () => <Open items={ships} defaultValue={null} />,
  loading: () => <Open defaultValue={null} loadItems={() => new Promise(() => undefined)} />,
  failed: () => <Open defaultValue={null} loadItems={() => Promise.reject(new Error('No answer'))} />,
  none: () => <Open items={[]} defaultValue={null} />,
};
