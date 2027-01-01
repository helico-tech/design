import { ScatterChart, type ScatterPoint } from '@helico-tech/ui/chart';
import * as React from 'react';
import { numbersFrom } from '../../data/metrics';
import { Panel, Specimen } from '../../kit/matrix';

function makePoints(count: number): ScatterPoint[] {
  const next = numbersFrom(23);
  return Array.from({ length: count }, (_, index) => {
    const x = Math.round(40 + next() * 460);
    return {
      id: String(index),
      label: `Crossing ${index + 1}`,
      series: index % 3 === 0 ? 'night' : 'day',
      x,
      y: Math.round(x / 30 + next() * 12 + (next() > 0.97 ? 30 : 0)),
    };
  });
}

const few = makePoints(60);
const many = makePoints(3000);
const axes = {
  title: 'Crossing',
  series: [
    { id: 'day', label: 'Day' },
    { id: 'night', label: 'Night' },
  ],
  x: { label: 'Passengers' },
  y: { label: 'Minutes to load' },
} as const;

export default function ScatterChartKit(): React.ReactElement {
  const [selected, setSelected] = React.useState<string | null>('7');
  return (
    <>
      <Panel title="60 points, one chosen">
        <Specimen width={480}>
          <ScatterChart
            {...axes}
            label="Passengers and minutes to load"
            points={few}
            selected={selected}
            onSelect={({ id }) => setSelected(id)}
            thresholds={[{ value: 24, label: '95% are under 24', tone: 'warning' }]}
          />
        </Specimen>
      </Panel>
      <Panel title="Only a part of the axes" note="Points outside of them are left out">
        <Specimen width={320}>
          <ScatterChart
            {...axes}
            label="Small crossings"
            points={few}
            x={{ label: 'Passengers', min: 0, max: 250 }}
            y={{ label: 'Minutes to load', min: 0, max: 20 }}
          />
        </Specimen>
      </Panel>
      <Panel title="3,000 points">
        <Specimen width={480}>
          <ScatterChart {...axes} label="Passengers and minutes to load, a year" points={many} />
        </Specimen>
      </Panel>
    </>
  );
}
