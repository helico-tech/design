import { Field, FieldArray, type FieldArrayProps, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { ForceLook, Panel, Specimen } from '../../kit/matrix';

const first = [{ id: 'first' }, { id: 'second' }];

function Travelers({
  layout,
  disabled,
}: Pick<FieldArrayProps<{ id: string }>, 'layout' | 'disabled'>): React.ReactElement {
  const [items, setItems] = React.useState(first);
  const nextId = React.useRef(0);
  return (
    <FieldArray
      label="Travelers"
      items={items}
      layout={layout}
      disabled={disabled}
      getName={(_item, index) => `Traveler ${index + 1}`}
      onAdd={() => {
        const id = `extra-${++nextId.current}`;
        setItems((rows) => [...rows, { id }]);
      }}
      onRemove={(id) => setItems((rows) => rows.filter((row) => row.id !== id))}
      onMove={setItems}
      min={1}
      max={5}
      renderItem={({ id }) => (
        <Field label="Name">
          <TextField name={`traveler-${id}`} />
        </Field>
      )}
    />
  );
}

export default function FieldArrayKit(): React.ReactElement {
  return (
    <Panel title="A booking for several people">
      <Travelers />
      <Specimen width={320}>
        <Travelers layout="cards" disabled />
      </Specimen>
      <ForceLook only={0} look="dragging" slot="sortable-list-item">
        <Travelers />
      </ForceLook>
    </Panel>
  );
}
