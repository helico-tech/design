import { SortableList } from '@helico-tech/ui/tree';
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
