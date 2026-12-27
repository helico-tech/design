import { Stack, TabLinks, Tabs, Text } from '@helico-tech/ui';
import { Anchor, Package, Users } from 'lucide-react';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

const items = [
  { value: 'facts', label: 'Facts', panel: <Text>Leaves at 07:10 from berth 2.</Text> },
  { value: 'cargo', label: 'Cargo', count: 48, panel: <Text>48 cars and 3 trucks.</Text> },
  { value: 'crew', label: 'Crew', panel: <Text>Seven people.</Text> },
  { value: 'log', label: 'Log', disabled: true, panel: <Text>Nothing yet.</Text> },
];
const many = Array.from({ length: 16 }, (_, index) => ({
  value: `berth-${index + 1}`,
  label: `Berth ${index + 1}`,
  panel: <Text>Free until 14:00.</Text>,
}));
const stay: React.MouseEventHandler = (event) => event.preventDefault();

export default function TabsKit(): React.ReactElement {
  return (
    <>
      <Panel title="With panels">
        <Tabs label="Crossing SK 112" items={items} />
      </Panel>
      <Panel title="With icons">
        <Tabs
          label="Crossing SK 113"
          defaultValue="cargo"
          items={[
            { ...items[0]!, icon: <Anchor /> },
            { ...items[1]!, icon: <Package /> },
            { ...items[2]!, icon: <Users /> },
          ]}
        />
      </Panel>
      <Panel title="As links" note="Each one is a page.">
        <Stack>
          <TabLinks
            label="Meridiaan"
            items={[
              { label: 'Overview', href: '#overview', onClick: stay },
              { label: 'Crossings', href: '#crossings', count: 1204, current: true, onClick: stay },
              { label: 'Repairs', href: '#repairs', onClick: stay },
            ]}
          />
        </Stack>
      </Panel>
      <Matrix title="States" rows={['open', 'other']} columns={looks}>
        {(row, look) => (
          <ForceLook look={look} slot="tab" only={row === 'open' ? 0 : 1}>
            <Tabs label={`${row} ${look}`} items={items.slice(0, 3)} />
          </ForceLook>
        )}
      </Matrix>
      <Panel title="No room">
        <Specimen width={320}>
          <Tabs label="Berths" items={many} defaultValue="berth-6" />
        </Specimen>
        <Specimen width={320} lang="de">
          <Tabs
            label="Überfahrt SK 112"
            defaultValue="permits"
            items={[
              { value: 'cargo', label: 'Ladungsverzeichnis', count: 48, panel: <Text>48 Autos.</Text> },
              { value: 'permits', label: 'Überfahrtsgenehmigungen', panel: <Text>Gültig bis Dezember.</Text> },
              { value: 'crew', label: 'Besatzung', panel: <Text>Sieben Personen.</Text> },
            ]}
          />
        </Specimen>
      </Panel>
    </>
  );
}
