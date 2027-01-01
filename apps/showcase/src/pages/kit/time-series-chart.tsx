import { ChartSync, createTimeBuffer, TimeSeriesChart } from '@helico-tech/ui/chart';
import * as React from 'react';
import { makeMetrics, metricsEnd, numbersFrom, routes } from '../../data/metrics';
import { Panel, Specimen } from '../../kit/matrix';

const hour = 3_600_000;
const day = makeMetrics(routes, 25);
const long = makeMetrics(routes, 2160);
const [first, second, third] = day.series;

/** Two hours without values, one value alone between them, and an hour that is not over. */
const broken = first!.values.map((value, index) => ([6, 7, 9, 10].includes(index) ? null : value));

const areas = day.series.slice(0, 3).map((one) => Object.assign({ type: 'area' as const }, one));

function Live(): React.ReactElement {
  const [buffer] = React.useState(() => {
    const made = createTimeBuffer({ series: ['requests'], capacity: 600 });
    const next = numbersFrom(11);
    for (let index = 0; index < 120; index += 1) {
      made.append(metricsEnd + index * 1000, { requests: 40 + Math.round(next() * 30) });
    }
    return made;
  });
  return (
    <TimeSeriesChart
      label="Requests in the last two minutes"
      height={160}
      buffer={buffer}
      window={120_000}
      series={[{ id: 'requests', label: 'Requests per second', type: 'area' }]}
    />
  );
}

export default function TimeSeriesChartKit(): React.ReactElement {
  const [range, setRange] = React.useState<readonly [number, number] | null>([
    metricsEnd - 16 * hour,
    metricsEnd - 11 * hour,
  ]);
  return (
    <>
      <Panel title="Lines">
        <Specimen width={720}>
          <TimeSeriesChart
            label="Bookings per hour"
            description="Bookings per hour on six routes"
            times={day.times}
            series={day.series}
            interval={hour}
            incompleteAfter={metricsEnd}
            curve="monotone"
          />
        </Specimen>
      </Panel>
      <Panel title="Gaps, a limit, an event and a chosen part">
        <Specimen width={720}>
          <TimeSeriesChart
            label="Bookings to Skarholm"
            legend="none"
            times={day.times}
            series={[{ ...first!, values: broken }]}
            interval={hour}
            thresholds={[{ value: 70, label: 'Limit 70', tone: 'danger' }]}
            markers={[
              { time: metricsEnd - 5 * hour, label: 'Release 2.4' },
              { time: metricsEnd - 20 * hour, label: 'Storm warning', tone: 'warning' },
            ]}
            range={range}
            onRangeChange={setRange}
          />
        </Specimen>
      </Panel>
      <Panel title="A part of the time, in steps" note="The axis ends at 60 here, and what is above it is cut off">
        <Specimen width={320}>
          <TimeSeriesChart
            label="Bookings to Skarholm this morning"
            legend="none"
            height={160}
            times={day.times}
            series={[{ ...first!, type: 'area' }]}
            interval={hour}
            curve="step"
            from={metricsEnd - 9.5 * hour}
            to={metricsEnd}
            max={60}
            incompleteAfter={metricsEnd - hour}
          />
        </Specimen>
        <Specimen width={320} lang="de">
          <TimeSeriesChart
            label="Buchungen je Stunde"
            height={160}
            times={day.times}
            series={[
              { ...second!, label: 'Fahrzeuganmeldungen' },
              { ...third!, label: 'Verspätungsbenachrichtigungen' },
            ]}
            interval={hour}
            markers={[{ time: metricsEnd - 11 * hour, label: 'Störungsmeldung im Buchungssystem', tone: 'danger' }]}
          />
        </Specimen>
      </Panel>
      <Panel title="Two charts with one crosshair" note="Areas and bars that lie on each other">
        <ChartSync>
          <Specimen width={480}>
            <TimeSeriesChart
              stacked
              label="Bookings, laid on each other"
              times={day.times}
              series={areas}
              interval={hour}
              curve="monotone"
            />
          </Specimen>
          <Specimen width={480}>
            <TimeSeriesChart
              label="Bookings as bars, with a line"
              times={day.times}
              series={[
                { ...first!, type: 'bar' },
                { ...second!, type: 'bar' },
                { ...third!, color: 'danger', label: 'Cancelled' },
              ]}
              interval={hour}
              incompleteAfter={metricsEnd}
            />
          </Specimen>
        </ChartSync>
      </Panel>
      <Panel title="90 days, 6 series of 2,160 values">
        <Specimen width={720}>
          <TimeSeriesChart label="Bookings in 90 days" times={long.times} series={long.series} />
        </Specimen>
      </Panel>
      <Panel title="From a buffer">
        <Specimen width={480}>
          <Live />
        </Specimen>
      </Panel>
    </>
  );
}
