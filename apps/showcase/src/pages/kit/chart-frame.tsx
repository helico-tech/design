import { Button, EmptyState } from '@helico-tech/ui';
import { ChartFrame, type ChartFrameProps, type ChartPlot, PlotLines, SeriesMarks } from '@helico-tech/ui/chart';
import * as React from 'react';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';
import { KeysOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const sold: Record<string, number[]> = {
  deck: [120, 140, 133, 160, 210, 260, 240],
  cabin: [40, 44, 38, 52, 80, 96, 90],
};
const frame = {
  height: 160,
  series: [
    { id: 'deck', label: 'Deck', value: '1,263' },
    { id: 'cabin', label: 'Cabin', value: '440' },
  ],
  x: { type: 'band', names: days },
  y: { type: 'number', min: 0, max: 300 },
  readout: {
    count: days.length,
    title: 'Day',
    nameOf: (index: number) => days[index]!,
    valueOf: (id: string, index: number) => sold[id]?.[index],
  },
} as const satisfies Partial<ChartFrameProps>;

/** A kind of chart that the library does not have: a step for each day. */
const steps = (plot: ChartPlot): React.ReactNode =>
  plot.series.map((one) => (
    <SeriesMarks key={one.id} plot={plot} series={one}>
      <PlotLines plot={plot}>
        {sold[one.id]!.map((value, index) => (
          <path
            key={days[index]}
            d={`M${plot.x.at(index - 0.4)} ${plot.y.at(value)}H${plot.x.at(index + 0.4)}`}
            stroke="currentColor"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </PlotLines>
    </SeriesMarks>
  ));

export default function ChartFrameKit(): React.ReactElement {
  const [hidden, setHidden] = React.useState<readonly string[]>(['cabin']);
  return (
    <>
      <Panel title="Everything around the data" note="Go over the plot, or use the arrow keys in it">
        <Specimen width={480}>
          <ChartFrame
            {...frame}
            height={240}
            y={{ ...frame.y, title: 'Tickets' }}
            label="Tickets per day"
            description="Tickets sold in the last seven days"
            thresholds={[{ value: 200, label: 'Goal 200', tone: 'success' }]}
            actions={<Button size="sm">Export</Button>}
          >
            {steps}
          </ChartFrame>
        </Specimen>
        <Specimen width={480}>
          <ChartFrame
            {...frame}
            label="Tickets per day, one hidden"
            legend="bottom"
            hiddenSeries={hidden}
            onHiddenSeriesChange={setHidden}
          >
            {steps}
          </ChartFrame>
        </Specimen>
      </Panel>
      <Panel title="As low as in a dashboard" note="The names of the lines stand above it, and cover nothing">
        <Specimen width={480}>
          <ChartFrame
            {...frame}
            height={130}
            legend="none"
            label="Tickets per day, low"
            thresholds={[
              { value: 200, label: 'Goal 200', tone: 'success' },
              { value: 60, label: 'Few' },
              { value: 30, label: 'Cancelled below 30', tone: 'danger' },
            ]}
            lines={[{ label: 'New fares', tone: 'warning' }]}
          >
            {steps}
          </ChartFrame>
        </Specimen>
      </Panel>
      <Panel title="Where the pointer or the keys are">
        <Scene id="chart-frame/keys" height={320} />
        <Scene id="chart-frame/choosing" height={320} />
      </Panel>
      <Matrix title="Signs in the legend" rows={['line', 'area', 'bar', 'point']} columns={looks}>
        {(mark, look) => (
          <ForceLook look={look} slot="chart-legend-item" only={0}>
            <ChartFrame {...frame} height={80} mark={mark} label={`Tickets, ${mark}, ${look}`}>
              {steps}
            </ChartFrame>
          </ForceLook>
        )}
      </Matrix>
      <Panel title="As a table">
        <Specimen width={480}>
          <ChartFrame {...frame} label="Tickets per day as a table" defaultView="table">
            {steps}
          </ChartFrame>
        </Specimen>
      </Panel>
      <Panel title="Without data" note="The height is the same, so nothing moves when the data comes">
        <Specimen width={320}>
          <ChartFrame
            {...frame}
            label="Tickets, loading"
            legend="none"
            status="loading"
            readout={{ ...frame.readout, count: 0 }}
          >
            {steps}
          </ChartFrame>
        </Specimen>
        <Specimen width={320}>
          <ChartFrame {...frame} label="Tickets, loading again" legend="none" status="loading">
            {steps}
          </ChartFrame>
        </Specimen>
        <Specimen width={320}>
          <ChartFrame
            {...frame}
            label="Tickets, none"
            legend="none"
            status="empty"
            empty={<EmptyState kind="no-results" title="No tickets in this period" />}
          >
            {steps}
          </ChartFrame>
        </Specimen>
        <Specimen width={320}>
          <ChartFrame {...frame} label="Tickets, failed" legend="none" status="error" onRetry={() => undefined}>
            {steps}
          </ChartFrame>
        </Specimen>
      </Panel>
      <Panel title="On a phone">
        <Specimen width={320}>
          <ChartFrame {...frame} label="Tickets on a phone">
            {steps}
          </ChartFrame>
        </Specimen>
      </Panel>
    </>
  );
}

export const scenes = {
  keys: () => (
    <KeysOnce slot="chart-plot" keys="ArrowRight ArrowRight ArrowRight ArrowDown">
      <ChartFrame {...frame} label="Tickets per day" dots={(id, index) => sold[id]?.[index]}>
        {steps}
      </ChartFrame>
    </KeysOnce>
  ),
  choosing: () => (
    <KeysOnce shift slot="chart-plot" keys="ArrowRight ArrowRight ArrowRight">
      <ChartFrame {...frame} label="Tickets per day" range={null} onRangeChange={() => undefined}>
        {steps}
      </ChartFrame>
    </KeysOnce>
  ),
};
