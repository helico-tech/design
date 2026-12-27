import { Heatmap, type HeatmapPlace } from '@helico-tech/ui/chart';
import * as React from 'react';
import { percent } from '../../data/formats';
import { numbersFrom } from '../../data/metrics';
import { Panel, Specimen } from '../../kit/matrix';
import { KeysOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const hours = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, '0')}:00`);
const next = numbersFrom(5);
const busy = days.map((_, day) =>
  hours.map((__, hour) =>
    day === 6 && hour < 5 ? null : Math.round((Math.sin(((hour - 6) / 24) * Math.PI * 2) + 1.2) * 60 + next() * 30),
  ),
);
const weeks = ['Week 0', 'Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5'];
const groups = ['2 Nov', '9 Nov', '16 Nov', '23 Nov', '30 Nov', '7 Dec'];
const kept = groups.map((_, row) =>
  weeks.map((__, week) => (week + row > 5 ? null : 0.95 ** (week * (3 + (row % 3))))),
);

export default function HeatmapKit(): React.ReactElement {
  const [selected, setSelected] = React.useState<HeatmapPlace | null>({ row: 2, column: 9 });
  return (
    <>
      <Panel title="Hours of a week, one chosen">
        <Specimen width={720}>
          <Heatmap
            label="Passengers per hour"
            title="Hour"
            columns={hours}
            rows={days}
            values={busy}
            selected={selected}
            onSelect={setSelected}
          />
        </Specimen>
      </Panel>
      <Panel title="Where the keys are">
        <Scene id="heatmap/keys" height={320} />
      </Panel>
      <Panel title="Who comes back" note="The weeks to come have no value">
        <Specimen width={480}>
          <Heatmap
            showValues
            label="Passengers who come back"
            title="Week"
            columns={weeks}
            rows={groups}
            values={kept}
            min={0}
            max={1}
            format={percent}
          />
        </Specimen>
      </Panel>
      <Panel
        title="On a phone"
        note="The numbers go when a cell has no room for them. They are in the tooltip and in the table"
      >
        <Specimen width={320}>
          <Heatmap
            showValues
            label="Passengers per hour, on a phone"
            title="Hour"
            columns={hours}
            rows={days}
            values={busy}
          />
        </Specimen>
        <Specimen width={320}>
          <Heatmap label="Passengers next week" title="Hour" columns={hours} rows={days} values={days.map(() => [])} />
        </Specimen>
      </Panel>
      <Panel title="More and less">
        <Specimen width={480}>
          <Heatmap
            showValues
            label="Change against last year"
            title="Week"
            scale="diverging"
            columns={weeks}
            rows={days.slice(0, 4)}
            values={days.slice(0, 4).map((_, row) => weeks.map((__, week) => week * 6 - row * 5 - 8))}
            format={{ signDisplay: 'exceptZero' }}
          />
        </Specimen>
      </Panel>
    </>
  );
}

export const scenes = {
  keys: () => (
    <KeysOnce slot="chart-plot" keys="ArrowRight ArrowRight ArrowRight ArrowDown ArrowDown">
      <Heatmap label="Passengers per hour" title="Hour" columns={hours} rows={days} values={busy} />
    </KeysOnce>
  ),
};
