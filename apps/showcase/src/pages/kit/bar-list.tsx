import { BarList } from '@helico-tech/ui';
import * as React from 'react';
import { percent } from '../../data/formats';
import { ForceLook, looks, Panel, Specimen } from '../../kit/matrix';

const items = [
  { id: 'skarholm', label: 'Skarholm', value: 4210 },
  { id: 'norvik', label: 'Norvik', value: 3120 },
  { id: 'veldhaven', label: 'Veldhaven', value: 2890 },
  { id: 'ostrand', label: 'Ostrand and the islands of the northern strait', value: 1204 },
  { id: 'lillesund', label: 'Lillesund', value: 640 },
  { id: 'tarnby', label: 'Tarnby', value: 0 },
  { id: 'holm', label: 'Holm', value: null },
];
const links = items.slice(0, 3).map((item) => Object.assign({ href: '#' }, item));
const ignore = (): void => undefined;

export default function BarListKit(): React.ReactElement {
  const [selected, setSelected] = React.useState('norvik');
  return (
    <>
      <Panel title="Only to read">
        <Specimen width={320}>
          <BarList label="Bookings per route" items={items} limit={5} />
        </Specimen>
        <Specimen width={320}>
          <BarList
            label="Bookings per kind"
            items={[
              { id: 'deck', label: 'Deck', value: 9, color: 'blue' },
              { id: 'cabin', label: 'Cabin', value: 5, color: 'orange' },
            ]}
          />
        </Specimen>
        <Specimen width={320}>
          <BarList label="Nothing" items={[]} />
        </Specimen>
      </Panel>
      <Panel title="Of a known whole, one chosen, and long words">
        <Specimen width={320}>
          <BarList
            label="How full the ships are"
            max={1}
            format={percent}
            items={[
              { id: 'halvard', label: 'Halvard', value: 0.94, selected: true },
              { id: 'ines', label: 'Ines', value: 0.61 },
            ]}
          />
        </Specimen>
        <Specimen width={160} lang="de">
          <BarList
            label="Störungen"
            items={[
              { id: 'a', label: 'Fahrplanübertragungsfehler', value: 1_234_567, color: 'danger' },
              { id: 'b', label: 'Schiffsantriebsüberwachung', value: 340_100, color: 'warning' },
            ]}
          />
        </Specimen>
      </Panel>
      <Panel title="As a filter">
        <Specimen width={320}>
          <BarList
            label="Bookings per route, as a filter"
            items={items.map((item) => Object.assign({ selected: item.id === selected }, item))}
            onSelect={setSelected}
            onInclude={setSelected}
            onExclude={ignore}
          />
        </Specimen>
      </Panel>
      <Panel title="States">
        {looks.map((look) => (
          <Specimen key={look} width={240}>
            <ForceLook look={look} slot={look === 'focus' ? 'bar-list-link' : 'bar-list-item'} only={1}>
              <BarList label={`Bookings, ${look}`} items={links} />
            </ForceLook>
          </Specimen>
        ))}
      </Panel>
    </>
  );
}
