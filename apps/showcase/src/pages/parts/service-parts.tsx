import {
  Banner,
  Button,
  Card,
  DescriptionList,
  DesignProvider,
  EmptyState,
  FormattedNumber,
  RangeIndicator,
  SidebarItem,
  SidebarSection,
  Sparkline,
  Stack,
  Stat,
  StatGroup,
  type Status,
  StatusGrid,
  StatusIcon,
  type StatusProps,
  Table,
  type TableColumn,
  Text,
} from '@helico-tech/ui';
import { Panel, PanelGrid, type PanelPlace, PanelSection } from '@helico-tech/ui/board';
import { ChartSync, type TimeMarker, TimeSeriesChart } from '@helico-tech/ui/chart';
import { ScrollText, Server, TriangleAlert } from 'lucide-react';
import * as React from 'react';
import { finePercent, milliseconds, percent, points } from '../../data/formats';
import {
  daysBefore,
  errorLimit,
  type Health,
  measureAt,
  type NightTotals,
  type Reading,
  readingOf,
  release,
  serviceGroups,
  type ServiceMeasure,
  services,
  silence,
  stopped,
  totalsAt,
  totalsBefore,
} from '../../data/services';
import { chartedServices, type NightChart, type Span, useNightCharts, useNightClock } from './night';

const second = 1000;
const minute = 60 * second;

export interface NightProps {
  /** Nothing is wrong tonight. */
  calm: boolean;
  /** The time at which people stopped the picture. */
  heldAt: number | null;
}

const signs: Readonly<Record<Health, { status: Status; words: string }>> = {
  down: { status: 'failed', words: 'Down' },
  slow: { status: 'late', words: 'Slow' },
  well: { status: 'ok', words: 'Well' },
};
/** A block has only the words of the library for its status, and a service is slow and not late. */
const strings = { statusFailed: 'Down', statusLate: 'Slow', statusOk: 'Well' };

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' });
const dayName = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
const nameOfAnswer = (value: number): string =>
  value >= 1000 ? `${Math.round(value / 100) / 10} s` : `${Math.round(value)} ms`;

function HealthSign({ health }: { health: Health }): React.ReactElement {
  const { status, words } = signs[health];
  return <StatusIcon status={status}>{words}</StatusIcon>;
}

function describe({ health, answer, errors, service }: Reading): string {
  if (health === 'down') return `since ${clock.format(stopped)}`;
  if (answer === null) return 'no numbers now';
  const isSlow = answer > service.limit || (errors ?? 0) > errorLimit;
  return isSlow ? `answers in ${nameOfAnswer(answer)}` : nameOfAnswer(answer);
}

const readAll = (time: number, calm: boolean): readonly Reading[] =>
  services.map((service) => readingOf(service, time, calm));

// ---- At the side ---------------------------------------------------------------------------------------------------------

interface ServiceListProps extends NightProps {
  selected: string;
  onSelect: (id: string) => void;
}

/** Those that need somebody stand first, and also in their own group. */
export function ServiceList({ calm, heldAt, selected, onSelect }: ServiceListProps): React.ReactElement {
  const time = useNightClock(heldAt, 5 * second);
  const readings = readAll(time, calm);
  const ill = readings.filter(({ health }) => health !== 'well');
  const itemOf = ({ service: { id, name }, health }: Reading): React.ReactElement => (
    <SidebarItem
      key={id}
      icon={health === 'well' ? <Server /> : <TriangleAlert />}
      tone={health === 'down' ? 'danger' : health === 'slow' ? 'warning' : undefined}
      badge={health === 'well' ? undefined : signs[health].words}
      selected={id === selected}
      onClick={() => onSelect(id)}
    >
      {name}
    </SidebarItem>
  );
  return (
    <>
      {ill.length > 0 ? <SidebarSection title="Need attention">{ill.map(itemOf)}</SidebarSection> : null}
      {serviceGroups.map(({ id, title }) => (
        <SidebarSection key={id} title={title} collapsible>
          {readings.filter(({ service, health }) => service.group === id && health === 'well').map(itemOf)}
        </SidebarSection>
      ))}
    </>
  );
}

// ---- One service ---------------------------------------------------------------------------------------------------------

interface ServiceDetailsProps extends NightProps {
  id: string;
  onReadLog: (id: string) => void;
}

export function ServiceDetails({ id, calm, heldAt, onReadLog }: ServiceDetailsProps): React.ReactElement {
  const time = useNightClock(heldAt, second);
  const service = services.find((one) => one.id === id);
  if (!service) {
    return (
      <EmptyState size="sm" icon={<Server />} title="No service is open">
        Choose one of the blocks or a row of the table to see how it is.
      </EmptyState>
    );
  }
  const reading = readingOf(service, time, calm);
  const { health, answer, errors, processor, requests } = reading;
  return (
    <Stack gap="lg">
      <Stack gap="xs">
        {/* oxlint-disable-next-line jsx-a11y/heading-has-content -- Text puts its children in it. */}
        <Text variant="heading" render={<h2 />}>
          {service.name}
        </Text>
        <HealthSign health={health} />
        {id === 'ticket-api' && health !== 'well' ? (
          <Text tone="secondary">
            Slow since release {release.name} at {clock.format(release.time)}. It dropped the index seats_by_crossing.
          </Text>
        ) : null}
        {health === 'down' ? (
          <Text tone="secondary">
            It stopped at {clock.format(stopped)}. Ships still have the tides of tomorrow, and not those of the new
            year.
          </Text>
        ) : null}
      </Stack>
      <Stack gap="md">
        <RangeIndicator
          label="Slowest answers"
          value={answer}
          min={0}
          max={service.limit * 2.5}
          high={service.limit}
          format={milliseconds}
        />
        <RangeIndicator
          label="Errors"
          value={errors}
          min={0}
          max={errorLimit * 4}
          high={errorLimit}
          format={finePercent}
        />
        <RangeIndicator label="Processor" value={processor} min={0} max={1} high={0.8} format={percent} />
      </Stack>
      <DescriptionList
        items={[
          { label: 'Requests a second', value: <FormattedNumber value={requests && Math.round(requests)} /> },
          { label: 'Team', value: service.team },
          { label: 'Version', value: service.version },
          { label: 'Copies', value: <FormattedNumber value={service.copies} /> },
        ]}
      />
      <DesignProvider strings={strings}>
        <StatusGrid
          label="The last 90 days"
          size="sm"
          groups={[
            {
              id: 'days',
              title: 'The last 90 days',
              cells: daysBefore(service).map((one) => ({
                id: String(one.time),
                label: dayName.format(one.time),
                status: signs[one.health].status,
                detail: one.minutes === 0 ? undefined : `${one.minutes} minutes`,
              })),
            },
          ]}
        />
      </DesignProvider>
      <Button icon={<ScrollText />} onClick={() => onReadLog(id)}>
        Read its log
      </Button>
    </Stack>
  );
}

// ---- The tab Metrics -----------------------------------------------------------------------------------------------------

const wholeNumber: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };

function Totals({ calm, heldAt }: NightProps): React.ReactElement {
  const time = useNightClock(heldAt, second);
  // The small lines need 30 times 40 services, so not at each second.
  const slow = Math.floor(time / (10 * second)) * 10 * second;
  const trends = React.useMemo(
    () => Array.from({ length: 31 }, (_, index) => totalsAt(slow - (30 - index) * 30 * second, calm)),
    [slow, calm],
  );
  const now = totalsAt(time, calm);
  const before = totalsBefore(time);
  // Every number goes up and down a little. Only what is more than that gets a colour.
  const line = (of: (one: NightTotals) => number): React.ReactElement => (
    <Sparkline label={null} points={trends.map(of)} min={0} />
  );
  return (
    <StatGroup label="All services together">
      <Stat
        label="Services in trouble"
        value={now.trouble}
        info="A service is in trouble when it stands still, when its answers are slower than its limit, or when more than 1% of them go wrong."
        trend={line(({ trouble }) => trouble)}
      />
      <Stat
        label="Slowest answers"
        value={now.answer}
        format={milliseconds}
        change={now.answer / before.answer - 1}
        changeFormat={percent}
        period="a week earlier"
        better={now.answer > before.answer * 1.25 ? 'down' : 'neutral'}
        info="19 of 20 requests get an answer in less time than this. The average of all services that passengers use."
        trend={line(({ answer }) => answer)}
      />
      <Stat
        label="Errors"
        value={now.errors}
        format={finePercent}
        change={(now.errors - before.errors) * 100}
        changeFormat={points}
        period="a week earlier"
        better={now.errors > before.errors * 2 ? 'down' : 'neutral'}
        info="Of all requests, how many ended in an error of ours. The change is in points."
        trend={line(({ errors }) => errors)}
      />
      <Stat
        label="Requests a second"
        value={now.requests}
        format={wholeNumber}
        change={now.requests / before.requests - 1}
        changeFormat={percent}
        period="a week earlier"
        trend={line(({ requests }) => requests)}
      />
    </StatGroup>
  );
}

interface PickProps extends NightProps {
  selected: string;
  onSelect: (id: string) => void;
}

function Blocks({ calm, heldAt, selected, onSelect }: PickProps): React.ReactElement {
  const time = useNightClock(heldAt, 5 * second);
  const readings = readAll(time, calm);
  return (
    <DesignProvider strings={strings}>
      <StatusGrid
        label="All services"
        size="lg"
        selected={selected || null}
        onSelect={onSelect}
        groups={serviceGroups.map(({ id, title }) => ({
          id,
          title,
          cells: readings
            .filter(({ service }) => service.group === id)
            .map((reading) => ({
              id: reading.service.id,
              label: reading.service.name,
              status: signs[reading.health].status,
              detail: describe(reading),
            })),
        }))}
      />
    </DesignProvider>
  );
}

interface MeasureWords {
  title: string;
  format: Intl.NumberFormatOptions;
  max?: number;
}
const measureWords: Readonly<Record<ServiceMeasure, MeasureWords>> = {
  requests: { title: 'Requests a second', format: wholeNumber },
  answer: { title: 'Slowest answers', format: milliseconds },
  errors: { title: 'Errors', format: { ...percent, maximumFractionDigits: 1 } },
  processor: { title: 'Processor', format: percent, max: 1 },
};
const chartLayout = (id: string): readonly PanelPlace[] =>
  (['requests', 'answer', 'errors', 'processor'] as const).map((measure, index) => ({
    id: `${id}-${measure}`,
    column: index * 3,
    row: 0,
    width: 3,
    height: 2,
  }));

/** It has a clock of its own, so that a new number does not draw its chart again. */
function LastValue({
  chart: { service, measure },
  calm,
  heldAt,
}: NightProps & { chart: NightChart }): React.ReactElement {
  const time = useNightClock(heldAt, second);
  return <FormattedNumber value={measureAt(service, measure, time, calm)} format={measureWords[measure].format} />;
}

const releases: readonly TimeMarker[] = [{ time: release.time, label: `Release ${release.name}` }];

function NightLine({
  chart: { service, measure, buffer },
  span,
  isIll,
  calm,
  heldAt,
}: NightProps & { chart: NightChart; span: Span; isIll: boolean }): React.ReactElement {
  const { title, format, max } = measureWords[measure];
  // The buffer goes on. What people see is a part of it that does not change any more.
  const still = React.useMemo(() => (heldAt === null ? null : buffer.snapshot()), [heldAt, buffer]);
  const limit = measure === 'answer' ? service.limit : measure === 'errors' ? errorLimit : null;
  const tone = isIll ? 'danger' : 'neutral';
  const series = [
    { id: 'before', label: 'A week earlier', color: 'gray' as const, values: still?.values['before'] },
    { id: 'now', label: 'Now', color: 'blue' as const, values: still?.values['now'] },
  ];
  return (
    <TimeSeriesChart
      label={`${service.name}, ${title.toLowerCase()}`}
      height="fill"
      legend="none"
      min={0}
      max={max}
      format={format}
      interval={span.step}
      series={series}
      {...(still
        ? { times: still.times, from: still.times.at(-1)! - span.length, to: still.times.at(-1)! }
        : { buffer, window: span.length })}
      thresholds={
        limit === null
          ? undefined
          : [{ value: limit, label: measure === 'errors' ? 'Limit 1%' : `Limit ${nameOfAnswer(limit)}`, tone }]
      }
      markers={
        !calm && service.id !== 'website' && service.id !== 'sign-in' && service.id !== 'seat-maps'
          ? releases
          : undefined
      }
    />
  );
}

function Charts({ span, calm, heldAt }: NightProps & { span: Span }): React.ReactElement {
  const charts = useNightCharts(span, calm, heldAt);
  const time = useNightClock(heldAt, 5 * second);
  return (
    <ChartSync>
      <Stack gap="xl">
        {chartedServices.map((service) => {
          const { health } = readingOf(service, time, calm);
          const own = charts.filter((chart) => chart.service === service);
          const isSilent = !calm && service.id === 'seat-maps' && span.id !== '1m' && time - span.length < silence.to;
          return (
            <PanelSection
              key={service.id}
              level={2}
              title={
                <Stack direction="row" gap="sm" align="baseline" wrap>
                  <span>{service.name}</span>
                  <HealthSign health={health} />
                  {isSilent ? (
                    <Text render={<span />} variant="caption" tone="secondary">
                      It sent no numbers from {clock.format(silence.from)} to {clock.format(silence.to)}
                    </Text>
                  ) : null}
                </Stack>
              }
            >
              <PanelGrid label={service.name} defaultLayout={chartLayout(service.id)} variant="flush">
                {own.map((chart) => (
                  <Panel
                    key={chart.measure}
                    id={`${service.id}-${chart.measure}`}
                    title={measureWords[chart.measure].title}
                    actions={<LastValue chart={chart} calm={calm} heldAt={heldAt} />}
                  >
                    <NightLine chart={chart} span={span} isIll={health !== 'well'} calm={calm} heldAt={heldAt} />
                  </Panel>
                ))}
              </PanelGrid>
            </PanelSection>
          );
        })}
      </Stack>
    </ChartSync>
  );
}

interface ServiceRow extends Reading {
  /** The slowest answers of the last 15 minutes, twice a minute. */
  line: readonly (number | null)[];
}
const healthOrder: readonly Health[] = ['down', 'slow', 'well'];

const columns: readonly TableColumn<ServiceRow>[] = [
  {
    id: 'name',
    header: 'Service',
    cell: ({ service }) => service.name,
    sortBy: ({ service }) => service.name,
    rowHeader: true,
  },
  {
    id: 'health',
    header: 'State',
    // Nearly all are well, and 36 signs of that would hide the four that are not.
    cell: ({ health }) =>
      health === 'well' ? <Text tone="secondary">{signs[health].words}</Text> : <HealthSign health={health} />,
    // And nothing else: with a number that changes all the time the rows would never stand still.
    sortBy: ({ health }) => healthOrder.indexOf(health),
    aside: true,
    width: 'fit',
  },
  {
    id: 'group',
    header: 'Group',
    cell: ({ service }) => serviceGroups.find(({ id }) => id === service.group)?.title,
    sortBy: ({ service }) => service.group,
    hideBelow: 'lg',
  },
  {
    id: 'requests',
    header: 'Requests a second',
    cell: ({ requests }) => <FormattedNumber value={requests} format={wholeNumber} />,
    sortBy: ({ requests }) => requests,
    align: 'end',
    hideBelow: 'lg',
  },
  {
    id: 'errors',
    header: 'Errors',
    cell: ({ errors }) => <FormattedNumber value={errors} format={finePercent} />,
    sortBy: ({ errors }) => errors,
    align: 'end',
  },
  {
    id: 'line',
    header: '15 minutes',
    cell: ({ line, service }) => <Sparkline label={null} points={line} min={0} max={service.limit * 2.5} />,
    hideBelow: 'md',
  },
  {
    id: 'answer',
    header: 'Slowest answers',
    cell: ({ answer, service }) => (
      <RangeIndicator
        size="sm"
        aria-label="Slowest answers"
        value={answer}
        min={0}
        max={service.limit * 2.5}
        high={service.limit}
        format={milliseconds}
      />
    ),
    sortBy: ({ answer, service }) => answer && answer / service.limit,
  },
];
const rowId = ({ service }: ServiceRow): string => service.id;
const rowStatus = ({ health }: ServiceRow): StatusProps | undefined =>
  health === 'down' ? { tone: 'danger' } : health === 'slow' ? { tone: 'warning' } : undefined;

function ServiceTable({ calm, heldAt, selected, onSelect }: PickProps): React.ReactElement {
  const time = useNightClock(heldAt, 5 * second);
  const rows = React.useMemo(
    () =>
      readAll(time, calm).map((reading): ServiceRow =>
        Object.assign(reading, {
          line: Array.from({ length: 31 }, (_, index) =>
            measureAt(reading.service, 'answer', time - (30 - index) * (minute / 2), calm),
          ),
        }),
      ),
    [time, calm],
  );
  return (
    <Card level={2} title="All services" padding="none">
      <Table
        label="All services"
        columns={columns}
        rows={rows}
        getRowId={rowId}
        defaultSort={{ column: 'health', direction: 'ascending' }}
        rowHeight="sm"
        rowStatus={rowStatus}
        selected={selected}
        onRowPress={(row) => onSelect(rowId(row))}
      />
    </Card>
  );
}

interface MetricsProps extends PickProps {
  span: Span;
  onReadTrouble: () => void;
}

export function Metrics({ span, onReadTrouble, ...night }: MetricsProps): React.ReactElement {
  return (
    <Stack gap="lg">
      {night.calm ? null : (
        <Banner
          live={false}
          tone="danger"
          title={`The ticket API is slow since release ${release.name}`}
          actions={<Button onClick={onReadTrouble}>Read what went wrong</Button>}
        >
          It began at {clock.format(release.time)}. Bookings and payments wait for it, and some people cannot pay.
        </Banner>
      )}
      <Totals {...night} />
      <Blocks {...night} />
      <Text variant="caption" tone="secondary">
        In all charts grey is the same time a week earlier. One second in one chart is that second in all of them.
      </Text>
      <Charts key={`${span.id} ${night.calm}`} span={span} calm={night.calm} heldAt={night.heldAt} />
      <ServiceTable {...night} />
    </Stack>
  );
}
