import { PieChart } from '@helico-tech/ui/chart';
import * as React from 'react';
import { Panel, Specimen } from '../../kit/matrix';

const tickets = [
  { id: 'deck', label: 'Deck', value: 5120 },
  { id: 'cabin', label: 'Cabin', value: 2210 },
  { id: 'car', label: 'Car', value: 1640 },
  { id: 'bike', label: 'Bicycle', value: 480 },
  { id: 'group', label: 'Group', value: 310 },
  { id: 'dog', label: 'Dog', value: 120 },
  { id: 'staff', label: 'Staff', value: 60 },
];

export default function PieChartKit(): React.ReactElement {
  const [selected, setSelected] = React.useState<string | null>('cabin');
  return (
    <>
      <Panel title="A pie" note="The smallest ones become Other">
        <Specimen width={320}>
          <PieChart
            label="Tickets by kind"
            title="Kind"
            valueLabel="Sold"
            slices={tickets}
            selected={selected}
            onSelect={setSelected}
          />
        </Specimen>
      </Panel>
      <Panel title="A donut">
        <Specimen width={320}>
          <PieChart
            label="Tickets by kind, as a donut"
            title="Kind"
            valueLabel="Sold"
            shape="donut"
            center="9,940 tickets"
            maxSlices={4}
            slices={tickets}
          />
        </Specimen>
        <Specimen width={320}>
          <PieChart label="Only one kind" title="Kind" valueLabel="Sold" shape="donut" slices={tickets.slice(0, 1)} />
        </Specimen>
      </Panel>
      <Panel title="On a phone, with long names">
        <Specimen width={320} lang="de">
          <PieChart
            label="Buchungen nach Vertriebsweg"
            title="Vertriebsweg"
            valueLabel="Buchungen"
            slices={[
              { id: 'web', label: 'Internetbuchungen', value: 6240 },
              { id: 'desk', label: 'Fahrkartenverkaufsstellen im Hafen', value: 1920 },
              { id: 'agent', label: 'Reiseveranstalter', value: 1410 },
              { id: 'phone', label: 'Telefonische Reservierungen', value: 370 },
            ]}
          />
        </Specimen>
      </Panel>
    </>
  );
}
