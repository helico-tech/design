import { IconButton, Stack, Text } from '@helico-tech/ui';
import { SortableList } from '@helico-tech/ui/tree';
import { Trash2 } from 'lucide-react';
import * as React from 'react';
import { ForceLook, Matrix, Panel, Specimen } from '../../kit/matrix';

const orientations = ['vertical', 'horizontal'] as const;

function Stops({ orientation }: { orientation: (typeof orientations)[number] }): React.ReactElement {
  const [stops, setStops] = React.useState(['Veldhaven', 'Sundholm', 'Marsk', 'Oostkade']);
  return (
    <SortableList
      aria-label="Stops"
      orientation={orientation}
      items={stops}
      getKey={(stop) => stop}
      getName={(stop) => stop}
      renderItem={(stop) => stop}
      canMove={(stop) => stop !== 'Oostkade'}
      onReorder={setStops}
    />
  );
}

/** A stop with more in it, and a button that takes it out of the route. */
function Route({ first }: { first: readonly string[] }): React.ReactElement {
  const [stops, setStops] = React.useState(first);
  return (
    <SortableList
      aria-label="Route"
      items={stops}
      getKey={(stop) => stop}
      getName={(stop) => stop}
      renderItem={(stop, index) => (
        <Stack direction="row" gap="sm" align="center" justify="between">
          <Text>
            {index + 1}. {stop}
          </Text>
          <IconButton
            size="sm"
            label={`Remove ${stop}`}
            icon={<Trash2 />}
            onClick={() => setStops(stops.filter((one) => one !== stop))}
          />
        </Stack>
      )}
      onReorder={setStops}
    />
  );
}

export default function SortableListKit(): React.ReactElement {
  return (
    <>
      {orientations.map((orientation) => (
        <Panel
          key={orientation}
          title={orientation}
          note="Drag a handle, press it for a menu, or use Alt and the arrows."
        >
          <Specimen width={orientation === 'vertical' ? 320 : 720}>
            <Stops orientation={orientation} />
          </Specimen>
        </Panel>
      ))}
      <Panel title="With a button in each item">
        <Specimen width={320}>
          <Route first={['Veldhaven', 'Sundholm', 'Marsk']} />
        </Specimen>
      </Panel>
      <Panel title="German, in 320 pixels">
        <Specimen width={320} lang="de">
          <Route first={['Geschwindigkeitsbegrenzungsaufhebung', 'Anlegestelle vor der Rettungswestenaufbewahrung']} />
        </Specimen>
      </Panel>
      <Panel title="Off">
        <Specimen width={320}>
          <SortableList
            aria-label="Stops"
            items={['Veldhaven', 'Sundholm']}
            getKey={(stop) => stop}
            getName={(stop) => stop}
            renderItem={(stop) => stop}
            onReorder={() => undefined}
            disabled
          />
        </Specimen>
      </Panel>
      <Matrix title="States" rows={orientations} columns={['hover', 'focus', 'dragging', 'before', 'after'] as const}>
        {(orientation, look) => (
          <Specimen width={200}>
            <ForceLook look={look} slot="sortable-list-item" only={1}>
              <Stops orientation={orientation} />
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
    </>
  );
}
