import { EmptyState, everything, IconButton, only } from '@helico-tech/ui';
import { Tree, type TreeProps } from '@helico-tech/ui/tree';
import { Copy, Folder, MapPin } from 'lucide-react';
import * as React from 'react';
import { movePlace, type Place, places } from '../../data/places';
import { ForceLook, Matrix, Panel, Specimen } from '../../kit/matrix';

const shared: Omit<TreeProps<Place>, 'ref'> = {
  label: 'Places',
  items: places,
  getKey: ({ id }) => id,
  getName: ({ name }) => name,
  getChildren: ({ children }) => children,
  renderItem: ({ name, children }) => ({ title: name, meta: children?.length }),
};

function Places(props: Partial<Omit<TreeProps<Place>, 'ref'>>): React.ReactElement {
  const [items, setItems] = React.useState(places);
  return (
    <Tree
      {...shared}
      items={items}
      defaultOpen={only('veldhaven')}
      onMove={({ item, parent, index }) => setItems(movePlace(items, item.id, parent?.id ?? null, index))}
      {...props}
    />
  );
}

/** Deep, and with words that do not break. */
const deep: readonly Place[] = [
  {
    id: 'hafen',
    name: 'Hafenbetriebsgesellschaft',
    children: [
      {
        id: 'anlage',
        name: 'Containerverladeanlage Nord',
        children: [
          {
            id: 'halle',
            name: 'Instandhaltungshalle',
            children: [
              { id: 'raum', name: 'Rettungswestenaufbewahrungsraum', children: [{ id: 'fach', name: 'Fach 12' }] },
            ],
          },
        ],
      },
    ],
  },
];

/** Branches that come later: one never comes, one cannot come. */
const later: readonly Place[] = [
  { id: 'slow', name: 'Harbour of Marsk' },
  { id: 'broken', name: 'Harbour of Oostkade' },
];

const berths = Array.from({ length: 5000 }, (_, index) => ({ id: `berth-${index}`, name: `Berth ${index + 1}` }));

export default function TreeKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use" note="Drag a row, open the menu of its handle, or use Alt and the arrows.">
        <Specimen width={320}>
          <Places selectionMode="single" defaultSelection={only('terminal-1')} />
        </Specimen>
      </Panel>
      {(['plain', 'nav'] as const).map((variant) => (
        <Panel key={variant} title={variant}>
          <Specimen width={320}>
            <Tree
              {...shared}
              variant={variant}
              defaultOpen={only('veldhaven', 'terminal-1')}
              renderItem={({ name, children }) => ({
                icon: children ? <Folder /> : <MapPin />,
                title: name,
                meta: children?.length,
                actions: <IconButton size="sm" label="Copy" icon={<Copy />} />,
              })}
              current="gate-a"
              isDisabled={({ id }) => id === 'workshop'}
              onItemPress={() => undefined}
            />
          </Specimen>
        </Panel>
      ))}
      <Panel title="Branches that come later">
        <Specimen width={320}>
          <Tree
            {...shared}
            items={later}
            canOpen={() => true}
            loadChildren={({ id }) =>
              id === 'slow' ? new Promise(() => undefined) : Promise.reject(new Error('The harbour does not answer'))
            }
            defaultOpen={only('slow', 'broken')}
          />
        </Specimen>
      </Panel>
      <Panel title="German and five levels deep, in 320 pixels">
        <Specimen width={320} lang="de">
          <Places items={deep} defaultOpen={everything} />
        </Specimen>
      </Panel>
      <Panel title="Many rows">
        <Specimen width={320} height={420}>
          <Tree {...shared} items={berths} fill />
        </Specimen>
      </Panel>
      <Panel title="Nothing">
        <Specimen width={320}>
          <Tree {...shared} items={[]} empty={<EmptyState title="No places" />} />
        </Specimen>
      </Panel>
      <Matrix
        title="States of a row"
        rows={['chosen', 'other'] as const}
        columns={['rest', 'hover', 'active', 'focus', 'dragging', 'before', 'after', 'inside'] as const}
      >
        {(row, look) => (
          <Specimen width={200}>
            <ForceLook look={look} slot="tree-item" only={1}>
              <Places
                selectionMode="single"
                {...(row === 'chosen' ? { defaultSelection: only('sundholm') } : {})}
                defaultOpen={only()}
              />
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
    </>
  );
}
