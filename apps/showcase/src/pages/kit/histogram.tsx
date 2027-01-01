import { Histogram } from '@helico-tech/ui/chart';
import * as React from 'react';
import { metricsEnd } from '../../data/metrics';
import { Panel, Specimen } from '../../kit/matrix';

const minute = 60_000;
const edges = Array.from({ length: 25 }, (_, index) => metricsEnd - (24 - index) * 5 * minute);
const normal = edges.slice(1).map((_, index) => 40 + ((index * 37) % 23));

export default function HistogramKit(): React.ReactElement {
  const [range, setRange] = React.useState<readonly [number, number] | null>([edges[8]!, edges[14]!]);
  return (
    <>
      <Panel title="Lines of a log, and a chosen part" note="Drag, or press Shift and an arrow and then Enter">
        <Specimen width={720}>
          <Histogram
            label="Lines of the log in two hours"
            height={160}
            title="Time"
            unit="time"
            edges={edges}
            range={range}
            onRangeChange={setRange}
            series={[
              { id: 'info', label: 'Normal', color: 'gray', counts: normal },
              {
                id: 'error',
                label: 'Error',
                color: 'danger',
                counts: normal.map((_, index) => (index > 10 && index < 15 ? 18 : 1)),
              },
            ]}
          />
        </Specimen>
      </Panel>
      <Panel title="Buckets of numbers">
        <Specimen width={480}>
          <Histogram
            label="Minutes late"
            legend="none"
            title="Minutes late"
            edges={[0, 5, 10, 15, 20, 30, 45, 60]}
            series={[{ id: 'crossings', label: 'Crossings', counts: [310, 120, 64, 31, 24, 9, 3] }]}
          />
        </Specimen>
      </Panel>
    </>
  );
}
