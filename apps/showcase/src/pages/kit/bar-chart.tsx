import { BarChart } from '@helico-tech/ui/chart';
import * as React from 'react';
import { routes } from '../../data/metrics';
import { Panel, Specimen } from '../../kit/matrix';

const series = [
  { id: 'this', label: 'This week', values: [420, 380, 310, 240, 190, 120] },
  { id: 'last', label: 'Last week', values: [390, 402, 280, 260, null, 96] },
];

export default function BarChartKit(): React.ReactElement {
  const [selected, setSelected] = React.useState<number | null>(1);
  return (
    <>
      <Panel title="Beside each other">
        <Specimen width={480}>
          <BarChart label="Bookings per route" names={routes} title="Route" series={series} />
        </Specimen>
        <Specimen width={480}>
          <BarChart
            showValues
            label="Bookings per route, one chosen"
            legend="none"
            names={routes}
            title="Route"
            series={series.slice(0, 1)}
            selected={selected}
            onSelect={setSelected}
          />
        </Specimen>
      </Panel>
      <Panel title="On each other, and below zero">
        <Specimen width={480}>
          <BarChart
            stacked
            label="Change of bookings"
            names={routes}
            title="Route"
            format={{ signDisplay: 'exceptZero' }}
            series={[
              { id: 'new', label: 'New', color: 'success', values: [40, 32, 28, 20, 12, 8] },
              { id: 'moved', label: 'Moved here', values: [12, 8, 16, 4, 9, 2] },
              { id: 'cancelled', label: 'Cancelled', color: 'danger', values: [-18, -40, -9, -12, -30, -4] },
            ]}
          />
        </Specimen>
      </Panel>
      <Panel title="Sideways, for long names">
        <Specimen width={480}>
          <BarChart
            showValues
            orientation="horizontal"
            label="Reasons of a delay"
            legend="none"
            title="Reason"
            names={['Weather', 'Late arrival of the ship before', 'Loading of trucks', 'Fahrplanübertragungsfehler']}
            series={[{ id: 'delays', label: 'Delays', values: [64, 41, 22, 9] }]}
          />
        </Specimen>
        <Specimen width={320}>
          <BarChart
            showValues
            orientation="horizontal"
            label="Change in minutes"
            legend="none"
            title="Route"
            names={routes}
            series={[{ id: 'change', label: 'Change', values: [-4, 6, 2, -1, 0, 3] }]}
          />
        </Specimen>
      </Panel>
      <Panel title="A limit, and parts of a whole that lie">
        <Specimen width={480}>
          <BarChart
            stacked
            orientation="horizontal"
            label="Cars per ship"
            title="Ship"
            names={['Halvard', 'Ingrid', 'Solveig']}
            thresholds={[{ value: 140, label: 'Room for 140', tone: 'warning' }]}
            series={[
              { id: 'booked', label: 'Booked', values: [96, 121, 64] },
              { id: 'waiting', label: 'Waiting', values: [12, 31, null] },
            ]}
          />
        </Specimen>
      </Panel>
      <Panel title="On a phone, with long names">
        <Specimen width={320} lang="de">
          <BarChart
            showValues
            orientation="horizontal"
            label="Gründe für Verspätungen in Minuten"
            legend="none"
            title="Grund"
            names={[
              'Fahrplanübertragungsfehler',
              'Verspätete Ankunft des Schiffes',
              'Verladung der Lastwagen',
              'Wetter',
            ]}
            series={[{ id: 'delays', label: 'Verspätungen', values: [12_480, 9_310, 4_050, 720] }]}
          />
        </Specimen>
      </Panel>
    </>
  );
}
