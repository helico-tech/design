import { Button, Field, Stack, Text } from '@helico-tech/ui';
import { Listbox } from '@helico-tech/ui/list';
import { Anchor, Ship, Waves } from 'lucide-react';
import { ForceLook, Matrix, Panel, Specimen } from '../../kit/matrix';

const ships = [
  { value: 'mette', label: 'Mette Rask', description: 'Container ship, 210 m', icon: <Ship /> },
  { value: 'nordkai', label: 'Nordkai', description: 'Tug', icon: <Anchor /> },
  { value: 'sundholm', label: 'Sundholm', description: 'Under repair until Monday', icon: <Waves />, disabled: true },
  { value: 'veldhaven', label: 'Veldhaven', description: 'Ferry', icon: <Ship /> },
];
const quays = [
  {
    label: 'North side',
    options: [
      { value: 'n1', label: 'Quay 1' },
      { value: 'n2', label: 'Quay 2' },
    ],
  },
  {
    label: 'South side',
    options: [
      { value: 's1', label: 'Quay 7' },
      { value: 's2', label: 'Quay 8', disabled: true },
      { value: 's3', label: 'Quay 9' },
    ],
  },
];
const containers = Array.from({ length: 5000 }, (_, index) => ({
  value: `c${index}`,
  label: `HLXU ${String(200000 + index * 37)}`,
}));
const states = ['rest', 'invalid', 'read-only', 'disabled'] as const;

export default function ListboxKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Specimen width={320}>
          <Field label="Ship" description="The arrow keys choose too.">
            <Listbox items={ships} defaultValue="nordkai" />
          </Field>
        </Specimen>
        <Specimen width={320}>
          <Field label="Containers" description="5,000 of them. Shift and a press take all between two.">
            <Listbox
              multiple
              searchable
              items={containers}
              defaultValue={['c2', 'c3', 'c8']}
              footer={
                <Stack direction="row" justify="between" align="center">
                  <Text tone="secondary">Chosen containers go with the next train.</Text>
                  <Button size="sm">Add</Button>
                </Stack>
              }
            />
          </Field>
        </Specimen>
      </Panel>
      <Matrix title="States" rows={['box', 'plain']} columns={states}>
        {(frame, state) => (
          <Specimen width={200}>
            <Listbox
              aria-label={`${frame} ${state}`}
              frame={frame}
              items={quays}
              defaultValue="n2"
              invalid={state === 'invalid'}
              readOnly={state === 'read-only'}
              disabled={state === 'disabled'}
            />
          </Specimen>
        )}
      </Matrix>
      <Matrix title="Options" rows={['one', 'several']} columns={['rest', 'hover', 'focus']}>
        {(kind, look) => (
          <Specimen width={200}>
            <ForceLook slot="option" look={look} only={1}>
              {kind === 'one' ? (
                <Listbox aria-label={`${kind} ${look}`} items={ships} defaultValue="mette" />
              ) : (
                <Listbox aria-label={`${kind} ${look}`} multiple items={quays} defaultValue={['n1', 's3']} />
              )}
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Panel title="Nothing in it">
        <Specimen width={240}>
          <Listbox aria-label="Empty" items={[]} empty="No ships today" />
        </Specimen>
      </Panel>
    </>
  );
}
