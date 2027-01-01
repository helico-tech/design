import {
  AppShell,
  Badge,
  BarList,
  Button,
  Card,
  EmptyState,
  type Filter,
  FilterBar,
  type FilterField,
  filtersToText,
  FormattedNumber,
  Pagination,
  passesFilters,
  RelativeTime,
  Select,
  Sidebar,
  SidebarItem,
  SidebarSection,
  Sparkline,
  Stack,
  Stat,
  StatGroup,
  type StatusProps,
  Table,
  type TableColumn,
  type TableSort,
  textToFilters,
  toast,
  Toolbar,
  ToolbarButton,
} from '@helico-tech/ui';
import { Panel, PanelGrid, type PanelPlace } from '@helico-tech/ui/board';
import {
  BarChart,
  ChartSync,
  FunnelChart,
  Heatmap,
  PieChart,
  type TimeMarker,
  TimeSeriesChart,
} from '@helico-tech/ui/chart';
import {
  ChartSpline,
  CloudLightning,
  Compass,
  FilterX,
  Gift,
  LayoutDashboard,
  Link as LinkIcon,
  RotateCcw,
  Ship,
  Snowflake,
  Ticket,
  TimerReset,
  Waves,
} from 'lucide-react';
import * as React from 'react';
import { minutes, percent, points, wholeEuros } from '../data/formats';
import { useKept } from '../data/kept';
import { pause } from '../data/pause';
import {
  askSales,
  channels,
  delayReasons,
  periodOf,
  type SailedCrossing,
  type SalesAnswer,
  salesEnd,
  salesEvents,
  type SalesMeasure,
  salesPeriods,
  type SalesQuestion,
  salesRoutes,
  salesStart,
  weeksBack,
} from '../data/sales';
import { addressOf, useAddress, useQueryState, useShowcase } from '../settings';
import { AccountMenu } from './parts/account';
import { Palette } from './parts/palette';
import { ask, knownFilters, onlyValue, withoutValue } from './parts/question';

const hour = 3_600_000;
const day = 24 * hour;

// ---- The numbers at the top, and what the first chart can show ---------------------------------------------------------

interface Measure {
  id: SalesMeasure;
  label: string;
  /** Of its panel: "Ticket sales per day". */
  title: string;
  info: string;
  format: Intl.NumberFormatOptions;
  better: 'down' | 'up';
  /** A sum has a ground from zero, and an average is a line. */
  isSum: boolean;
  /** How a change is said: as a part of the value before, or as the difference with it. */
  difference?: Intl.NumberFormatOptions;
  goal?: { value: number; label: string };
}

const measures: readonly Measure[] = [
  {
    id: 'sales',
    label: 'Ticket sales',
    title: 'Ticket sales',
    info: 'All tickets that were paid, with tax. A ticket counts on the day on which it was bought.',
    format: wholeEuros,
    better: 'up',
    isSum: true,
  },
  {
    id: 'tickets',
    label: 'Tickets sold',
    title: 'Tickets sold',
    info: 'A car with its driver is one ticket.',
    format: {},
    better: 'up',
    isSum: true,
  },
  {
    id: 'onTime',
    label: 'Left on time',
    title: 'Crossings that left on time',
    info: 'Of all crossings, how many left within 5 minutes of their time. A cancelled one did not. The change is in points.',
    format: percent,
    better: 'up',
    isSum: false,
    difference: points,
    goal: { value: 0.85, label: 'Goal 85%' },
  },
  {
    id: 'delay',
    label: 'Average delay',
    title: 'Average delay',
    info: 'Of all crossings that sailed, also of those that were on time.',
    format: minutes,
    better: 'down',
    isSum: false,
    difference: minutes,
    goal: { value: 4, label: 'Goal 4 min' },
  },
  {
    id: 'cancelled',
    label: 'Cancelled',
    title: 'Cancelled crossings',
    info: 'Crossings that did not sail at all.',
    format: {},
    better: 'down',
    isSum: true,
    difference: {},
  },
];

function changeOf({ id, difference }: Measure, { numbers, before }: SalesAnswer): number | null {
  const [now, then] = [numbers[id], before?.[id] ?? null];
  if (now === null || then === null) return null;
  if (difference) return id === 'onTime' ? (now - then) * 100 : now - then;
  return then === 0 ? null : now / then - 1;
}

// ---- The question, as it stands in the address -------------------------------------------------------------------------

const fields: readonly FilterField[] = [
  {
    id: 'route',
    label: 'Route',
    icon: <Ship />,
    kind: 'choice',
    tests: ['is', 'isNot'],
    items: salesRoutes.map(({ id, name }) => ({ value: id, label: name })),
  },
  {
    id: 'channel',
    label: 'Bought at',
    icon: <Ticket />,
    kind: 'choice',
    tests: ['is', 'isNot'],
    items: channels.map(({ id, label }) => ({ value: id, label })),
  },
];

/** Whole hours are enough: "2026-12-08T14". */
const writeHour = (time: number): string => new Date(time).toISOString().slice(0, 13);
const readHour = (text: string | null): number => (text === null ? Number.NaN : Date.parse(`${text}:00:00Z`));

interface Asked {
  question: SalesQuestion;
  /** One of `salesPeriods`, or `part` when people chose one in a chart. */
  range: string;
}

function readQuestion(search: string, filters: readonly Filter[]): Asked {
  const query = new URLSearchParams(search);
  const [from, to] = [readHour(query.get('from')), readHour(query.get('to'))];
  const isPart = from >= salesStart && to <= salesEnd && to - from >= hour;
  const period = salesPeriods.find(({ id }) => id === query.get('range'))?.id ?? '90d';
  const chosen = (field: string, all: readonly { id: string }[]): number[] => {
    const own = filters.filter((filter) => filter.field === field);
    return all.flatMap(({ id }, place) => (passesFilters(own, () => id) ? place : []));
  };
  return {
    question: {
      ...(isPart ? { from, to } : periodOf(period)),
      routes: chosen('route', salesRoutes),
      channels: chosen('channel', channels),
    },
    range: isPart ? 'part' : period,
  };
}

/**
 * The answer is there at once. With `slow` it is not, as on a bad line: then the old one stays, and says that it is old.
 */
function useAnswer(question: SalesQuestion, slow: boolean): { answer: SalesAnswer | null; waits: boolean } {
  const key = JSON.stringify(question);
  const [arrived, setArrived] = React.useState(slow ? '' : key);
  React.useEffect(() => {
    if (!slow) return;
    let isWanted = true;
    const wait = async (): Promise<void> => {
      await pause(1600);
      if (isWanted) setArrived(key);
    };
    void wait();
    return () => {
      isWanted = false;
    };
  }, [key, slow]);
  const shown = slow ? arrived : key;
  const answer = React.useMemo(() => (shown === '' ? null : askSales(JSON.parse(shown) as SalesQuestion)), [shown]);
  return { answer, waits: shown !== key };
}

const dates = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const moments = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

/** "8 Dec to 10 Dec", or with the hours when the days do not say it. */
function nameOfPart(from: number, to: number): string {
  const isWhole = from % day === 0 && (to % day === 0 || to === salesEnd);
  if (!isWhole) return `${moments.format(from)} to ${moments.format(to)}`;
  const [first, last] = [dates.format(from), dates.format(to - 1)];
  return first === last ? first : `${first} to ${last}`;
}

/** In words, because it stands right after another number. */
const weekWords = [
  '',
  'a week',
  'two weeks',
  'three weeks',
  'four weeks',
  'five weeks',
  'six weeks',
  'seven weeks',
  'eight weeks',
];
const nameOfBefore = (question: SalesQuestion): string => {
  const weeks = weeksBack(question);
  return `${weeks === 13 ? 'a quarter' : (weekWords[weeks] ?? `about ${Math.round(weeks / 4.35)} months`)} earlier`;
};
const startOfLine = (words: string): string => words[0]!.toUpperCase() + words.slice(1);

const time = (index: number): number => salesStart + index * hour;
const routeFilter = (ids: readonly string[]): string => filtersToText([{ field: 'route', test: 'is', values: ids }]);

/** Questions that people ask often. Each is an address. */
const looks = [
  { id: 'all', label: 'Everything', icon: <Compass />, range: null, from: null, to: null, filter: null },
  {
    id: 'storm',
    label: 'The storm of 9 December',
    icon: <CloudLightning />,
    range: null,
    from: writeHour(Date.UTC(2026, 11, 7)),
    to: writeHour(Date.UTC(2026, 11, 13)),
    filter: null,
  },
  {
    id: 'boarding',
    label: 'The new way of boarding',
    icon: <TimerReset />,
    range: null,
    from: writeHour(Date.UTC(2026, 10, 10)),
    to: writeHour(Date.UTC(2026, 11, 8)),
    filter: routeFilter(salesRoutes.filter(({ cars }) => cars).map(({ id }) => id)),
  },
  {
    id: 'christmas',
    label: 'Christmas',
    icon: <Gift />,
    range: null,
    from: writeHour(Date.UTC(2026, 11, 14)),
    to: writeHour(salesEnd),
    filter: null,
  },
  {
    id: 'north',
    label: 'Routes to the north',
    icon: <Snowflake />,
    range: null,
    from: null,
    to: null,
    filter: routeFilter(salesRoutes.filter(({ north }) => north).map(({ id }) => id)),
  },
  {
    id: 'offices',
    label: 'Ticket offices this week',
    icon: <Ticket />,
    range: '7d',
    from: null,
    to: null,
    filter: filtersToText([{ field: 'channel', test: 'is', values: ['office'] }]),
  },
] as const;

const questionNames = ['range', 'from', 'to', 'filter'] as const;

// ---- The board ---------------------------------------------------------------------------------------------------------

/** On a screen of 1080 px people see the first three rows of panels: the charts on top are wide, and need less height. */
const startLayout: readonly PanelPlace[] = [
  { id: 'main', column: 0, row: 0, width: 7, height: 3 },
  { id: 'delays', column: 7, row: 0, width: 5, height: 3 },
  { id: 'watch-1', column: 0, row: 3, width: 3, height: 2 },
  { id: 'watch-2', column: 3, row: 3, width: 3, height: 2 },
  { id: 'watch-3', column: 6, row: 3, width: 3, height: 2 },
  { id: 'watch-4', column: 9, row: 3, width: 3, height: 2 },
  { id: 'reasons', column: 0, row: 5, width: 4, height: 4 },
  { id: 'crossings', column: 4, row: 5, width: 4, height: 4 },
  { id: 'routes', column: 8, row: 5, width: 4, height: 7 },
  { id: 'channels', column: 0, row: 9, width: 5, height: 3 },
  { id: 'offices', column: 5, row: 9, width: 3, height: 3 },
  { id: 'rush', column: 0, row: 12, width: 7, height: 4 },
  { id: 'kinds', column: 7, row: 12, width: 5, height: 4 },
  { id: 'funnel', column: 0, row: 16, width: 5, height: 5 },
  { id: 'back', column: 5, row: 16, width: 7, height: 5 },
];

const clocks = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, '0'));
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const compact: Intl.NumberFormatOptions = { notation: 'compact' };

const events: readonly TimeMarker[] = [
  { time: time(salesEvents.boarding), label: 'New way of boarding' },
  { time: time(salesEvents.storm.from), label: 'Storm', tone: 'warning' },
  { time: time(salesEvents.northClosed), label: 'North closed', tone: 'warning' },
];

interface BoardProps {
  answer: SalesAnswer | null;
  waits: boolean;
  measure: Measure;
  before: string;
  filters: readonly Filter[];
  /** One panel does not answer. */
  failed: boolean;
  onRetry: () => void;
  editable: boolean;
}

const setFilters = (next: readonly Filter[]): void => ask({ filter: filtersToText(next) || null, page: null });
const setRange = (id: string): void => ask({ range: id === '90d' ? null : id, from: null, to: null, page: null });

function Board({ answer, waits, measure, before, filters, failed, onRetry, editable }: BoardProps): React.ReactElement {
  const [layout, setLayout] = useKept<readonly PanelPlace[]>('analytics:board', startLayout);
  const status = waits || !answer ? 'loading' : 'ready';
  const step = answer?.step ?? day;
  const per = step === day ? 'per day' : 'per hour';
  const { from, to } = answer?.axis ?? { from: salesEnd - 90 * day, to: salesEnd };
  // From the first of the chosen places up to the end of the last one.
  const zoom =
    (every: number, hasBars = false) =>
    (part: [from: number, to: number] | null) => {
      if (!part) return;
      // A part of bars has the whole last one in it already.
      const last = hasBars ? part[1] - every : part[1];
      const start = every === day ? part[0] - day / 2 : part[0];
      const end = every === day ? last + day / 2 : last + hour;
      ask({
        from: writeHour(Math.max(salesStart, start)),
        to: writeHour(Math.min(salesEnd, end)),
        range: null,
        page: null,
      });
    };
  const shared = { height: 'fill', status, from, to, times: answer?.times ?? [], interval: step } as const;
  const isPartOfSales = filters.some(({ field }) => field === 'channel');
  // The ships do not know where a ticket was bought.
  const allTickets = isPartOfSales ? 'Of all tickets, wherever they were bought' : undefined;
  const values = answer?.measures[measure.id];
  const markers = measure.id === 'sales' || measure.id === 'tickets' ? events.slice(1) : events;
  const isSilent = from < time(salesEvents.silence.to) && to > time(salesEvents.silence.from);

  return (
    <ChartSync>
      <PanelGrid label="Sales and delays" layout={layout} onLayoutChange={setLayout} editable={editable}>
        <Panel
          id="main"
          level={2}
          title={`${measure.title} ${per}`}
          description={!measure.isSum || !isPartOfSales ? undefined : 'Only what the filters leave'}
        >
          <TimeSeriesChart
            {...shared}
            label={`${measure.title} ${per}`}
            series={[
              { id: 'now', label: 'This period', type: measure.isSum ? 'area' : 'line', values: values?.now ?? [] },
              ...(values?.before
                ? [
                    {
                      id: 'before',
                      label: startOfLine(before),
                      color: 'gray' as const,
                      values: values.before,
                    },
                  ]
                : []),
            ]}
            format={measure.format}
            incompleteAfter={answer?.incompleteAfter}
            markers={markers}
            thresholds={measure.goal ? [measure.goal] : undefined}
            onRangeChange={zoom(step)}
          />
        </Panel>
        <Panel
          id="delays"
          level={2}
          title="Minutes late, on the busiest routes"
          description={
            isSilent ? 'Average of 24 hours. The ships sent no reports on 17 and 18 November.' : 'Average of 24 hours'
          }
        >
          <TimeSeriesChart
            {...shared}
            label="Minutes late, on the busiest routes"
            times={answer?.delays.times ?? []}
            series={answer?.delays.series ?? []}
            interval={hour}
            format={minutes}
            min={0}
            onRangeChange={zoom(hour)}
          />
        </Panel>
        {(answer?.watch ?? Array.from({ length: 4 }, () => null)).map((route, index) => (
          <Panel
            key={`watch-${index + 1}`}
            id={`watch-${index + 1}`}
            level={2}
            title={route ? `${route.label} on time` : 'On time'}
            actions={route ? <FormattedNumber value={route.value} format={percent} /> : undefined}
          >
            <TimeSeriesChart
              {...shared}
              legend="none"
              label={route ? `${route.label}, crossings on time` : 'Crossings on time'}
              series={[
                {
                  id: 'onTime',
                  label: step === day ? 'On time in 7 days' : 'On time in 24 hours',
                  values: route?.values ?? [],
                },
              ]}
              format={percent}
              min={0}
              max={1}
              onRangeChange={zoom(step)}
            />
          </Panel>
        ))}
        <Panel
          id="reasons"
          level={2}
          title="Why crossings were late"
          description={allTickets ?? 'Minutes, all together'}
        >
          <BarChart
            label="Why crossings were late"
            height="fill"
            orientation="horizontal"
            title="Reason"
            status={failed ? 'error' : status}
            onRetry={onRetry}
            names={answer?.reasons.map(({ label }) => label) ?? delayReasons.map(({ label }) => label)}
            series={[
              { id: 'now', label: 'This period', values: answer?.reasons.map(({ value }) => value) ?? [] },
              ...(answer?.before
                ? [
                    {
                      id: 'before',
                      label: startOfLine(before),
                      color: 'gray' as const,
                      values: answer.reasons.map((reason) => reason.before),
                    },
                  ]
                : []),
            ]}
          />
        </Panel>
        <Panel id="crossings" level={2} title={`Crossings ${per}`} description={allTickets}>
          <TimeSeriesChart
            {...shared}
            label={`Crossings ${per}`}
            series={(answer?.punctual ?? []).map((one) =>
              Object.assign({}, one, {
                type: 'bar' as const,
                color: ({ onTime: 'gray', late: 'warning', cancelled: 'danger' } as const)[one.id],
              }),
            )}
            incompleteAfter={answer?.incompleteAfter}
            onRangeChange={zoom(step, true)}
          />
        </Panel>
        <Panel id="routes" level={2} title="Ticket sales by route" loading={status === 'loading'}>
          <BarList
            label="Ticket sales by route"
            items={answer?.routes ?? []}
            format={wholeEuros}
            limit={14}
            onInclude={(id) => setFilters(onlyValue(filters, 'route', id))}
            onExclude={(id) => setFilters(withoutValue(filters, 'route', id))}
          />
        </Panel>
        <Panel id="channels" level={2} title={`Where tickets were bought, ${per}`}>
          <TimeSeriesChart
            {...shared}
            stacked
            label={`Where tickets were bought, ${per}`}
            series={(answer?.byChannel ?? []).map((one) =>
              Object.assign({}, one, { type: 'area' as const, color: channelColors[one.id] }),
            )}
            format={wholeEuros}
            incompleteAfter={answer?.incompleteAfter}
            onRangeChange={zoom(step)}
          />
        </Panel>
        <Panel id="offices" level={2} title="Sales by place" loading={status === 'loading'}>
          <BarList
            label="Sales by place"
            items={(answer?.channels ?? []).map((one) => Object.assign({}, one, { color: channelColors[one.id] }))}
            format={wholeEuros}
            onInclude={(id) => setFilters(onlyValue(filters, 'channel', id))}
            onExclude={(id) => setFilters(withoutValue(filters, 'channel', id))}
          />
        </Panel>
        <Panel id="rush" level={2} title="When people buy" description="Tickets in an average hour">
          <Heatmap
            label="When people buy"
            height="fill"
            title="Hour"
            status={status}
            columns={clocks}
            rows={weekdays}
            values={answer?.rush ?? []}
          />
        </Panel>
        <Panel id="kinds" level={2} title="Kinds of tickets">
          <PieChart
            label="Kinds of tickets"
            height="fill"
            shape="donut"
            title="Kind"
            valueLabel="Tickets"
            status={status}
            slices={answer?.kinds ?? []}
            center={<FormattedNumber value={answer?.numbers.tickets} format={compact} />}
          />
        </Panel>
        <Panel id="funnel" level={2} title="From looking to paying" description="On the website and in the app">
          <FunnelChart
            label="From looking to paying"
            height="fill"
            title="Step"
            valueLabel="Orders"
            compareLabel={answer?.before ? startOfLine(before) : undefined}
            status={status}
            steps={answer?.funnel ?? []}
            format={compact}
            empty={
              <EmptyState size="sm" title="Nothing was bought there">
                Ticket offices and travel agents do not tell us who only looked.
              </EmptyState>
            }
          />
        </Panel>
        <Panel
          id="back"
          level={2}
          title="People who came back"
          description="Of those who sailed for the first time in a month, all of 2026"
        >
          <Heatmap
            label="People who came back"
            height="fill"
            title="Months later"
            status={status}
            columns={answer?.comeBack.months.map((_, index) => String(index + 1)) ?? []}
            rows={answer?.comeBack.months ?? []}
            values={answer?.comeBack.values ?? []}
            format={percent}
            min={0}
          />
        </Panel>
      </PanelGrid>
      {editable ? (
        <Stack direction="row" justify="end">
          <Button onClick={() => setLayout(startLayout)}>Put all panels back</Button>
        </Stack>
      ) : null}
    </ChartSync>
  );
}

/** A place keeps its colour when another one is filtered out. */
const channelColors: Readonly<Record<string, 'blue' | 'orange' | 'purple' | 'teal'>> = {
  website: 'blue',
  app: 'orange',
  office: 'teal',
  agents: 'purple',
};

// ---- The table ---------------------------------------------------------------------------------------------------------

const clock: Intl.DateTimeFormatOptions = {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
};
const reasonNames = new Map<string, string>(delayReasons.map(({ id, label }) => [id, label]));
/** A crossing that did not sail is worse than one that was late. */
const troubleOf = ({ cancelled, delay }: SailedCrossing): number => (cancelled ? 1000 : (delay ?? 0));

const columns: readonly TableColumn<SailedCrossing>[] = [
  {
    id: 'time',
    header: 'Crossing',
    cell: (crossing) => <RelativeTime date={crossing.time} mode="date" format={clock} timeZone="UTC" />,
    sortBy: (crossing) => crossing.time,
    rowHeader: true,
    width: 'fit',
  },
  {
    id: 'route',
    header: 'Destination',
    cell: ({ route }) => salesRoutes[route]!.name,
    sortBy: ({ route }) => salesRoutes[route]!.name,
  },
  { id: 'ship', header: 'Ship', cell: ({ ship }) => ship, sortBy: ({ ship }) => ship, hideBelow: 'md' },
  {
    id: 'why',
    header: 'Reason',
    cell: ({ reason }) => (reason ? reasonNames.get(reason) : <FormattedNumber value={null} />),
    sortBy: ({ reason }) => (reason ? reasonNames.get(reason)! : null),
  },
  {
    id: 'passengers',
    header: 'Passengers',
    cell: ({ passengers }) => <FormattedNumber value={passengers} />,
    sortBy: ({ passengers }) => passengers,
    align: 'end',
    hideBelow: 'lg',
  },
  {
    id: 'late',
    header: 'Late',
    cell: ({ cancelled, delay }) => (cancelled ? 'Cancelled' : `${delay} min`),
    sortBy: troubleOf,
    align: 'end',
    aside: true,
  },
];
const rowStatus = ({ cancelled, delay }: SailedCrossing): StatusProps | undefined => {
  if (cancelled) return { tone: 'danger' };
  return (delay ?? 0) >= 60 ? { tone: 'warning' } : undefined;
};
const crossingId = ({ id }: SailedCrossing): string => id;
const pageSize = 20;

const readSort = (text: string): TableSort => ({
  column: text.replace('-', ''),
  direction: text.startsWith('-') ? 'descending' : 'ascending',
});

function Troubles({ crossings, waits }: { crossings: readonly SailedCrossing[]; waits: boolean }): React.ReactElement {
  const [sortText, setSort] = useQueryState('sort', '-late');
  const [pageText, setPage] = useQueryState('page', '1');
  const sort = readSort(sortText);
  const sorted = React.useMemo(() => {
    const { column, direction } = readSort(sortText);
    const by = columns.find(({ id }) => id === column)?.sortBy ?? troubleOf;
    const sign = direction === 'ascending' ? 1 : -1;
    return crossings.toSorted((one, other) => {
      const [first, second] = [by(one), by(other)];
      if (typeof first === 'string' && typeof second === 'string') return sign * first.localeCompare(second);
      return sign * (Number(first) - Number(second));
    });
  }, [crossings, sortText]);
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const page = Math.min(pageCount, Math.max(1, Number.parseInt(pageText, 10) || 1));
  return (
    <Card
      level={2}
      title="Late and cancelled crossings"
      description="At least 15 minutes late, or not sailed at all"
      padding="none"
      actions={
        <Badge appearance="count" label={sorted.length === 1 ? '1 crossing' : `${sorted.length} crossings`}>
          {sorted.length}
        </Badge>
      }
      footer={
        pageCount > 1 ? (
          <Pagination
            aria-label="Pages of crossings"
            page={page}
            pageCount={pageCount}
            onPageChange={(next) => setPage(String(next))}
          />
        ) : undefined
      }
    >
      <Table
        label="Late and cancelled crossings"
        columns={columns}
        rows={sorted.slice((page - 1) * pageSize, page * pageSize)}
        getRowId={crossingId}
        sort={sort}
        sortRows={false}
        onSortChange={({ column, direction }) => {
          setPage('1');
          setSort(direction === 'descending' ? `-${column}` : column);
        }}
        rowStatus={rowStatus}
        loading={waits}
        empty={
          <EmptyState size="sm" icon={<Ship />} title="Every crossing left well">
            None of them was 15 minutes late or more, and none was cancelled.
          </EmptyState>
        }
      />
    </Card>
  );
}

// ---- The page ----------------------------------------------------------------------------------------------------------

async function copyLink(): Promise<void> {
  try {
    await navigator.clipboard.writeText(new URL(addressOf('/analytics'), location.origin).href);
    toast('The link is copied', { description: 'It has the period and the filters that you see now.' });
  } catch {
    toast('The browser does not allow it', { description: 'Copy the address of this page instead.' });
  }
}

export default function Analytics(): React.ReactElement {
  const { settings } = useShowcase();
  const { search } = useAddress();
  const [showId, setShow] = useQueryState('show', 'sales');
  const [filterText] = useQueryState('filter', '');
  // What the server does, in the address: `failed` for one panel, and `slow`.
  const [state, setState] = useQueryState('state', '');
  const [editable, setEditable] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [searching, setSearching] = React.useState(false);

  const filters = React.useMemo(() => knownFilters(textToFilters(filterText), fields), [filterText]);
  const { question, range } = readQuestion(search, filters);
  const { answer, waits } = useAnswer(question, state === 'slow');
  const measure = measures.find(({ id }) => id === showId) ?? measures[0]!;
  const before = nameOfBefore(question);
  const part = nameOfPart(question.from, question.to);
  const query = new URLSearchParams(search);
  const look = looks.find((one) => questionNames.every((name) => (query.get(name) ?? null) === one[name]));

  const retry = async (): Promise<void> => {
    setBusy(true);
    await pause(700);
    setBusy(false);
    setState('');
  };

  return (
    <AppShell
      product={{ name: 'Veldhaven Ferries', icon: <Waves /> }}
      title="Sales and delays"
      subtitle={<output>{`${part}, ${question.routes.length} of ${salesRoutes.length} routes`}</output>}
      breadcrumbs={[
        { label: 'Company', href: '#company', onClick: (event) => event.preventDefault() },
        { label: 'Sales and delays' },
      ]}
      account={<AccountMenu app="analytics" onCommands={() => setSearching(true)} />}
      actions={
        <ToolbarButton icon={<LinkIcon />} onClick={() => void copyLink()}>
          Copy link
        </ToolbarButton>
      }
      sidebar={
        <Sidebar label="Questions">
          <SidebarSection title="Often asked">
            {looks.map(({ id, label, icon, ...address }) => (
              <SidebarItem
                key={id}
                icon={icon}
                selected={id === look?.id}
                onClick={() =>
                  ask({ range: address.range, from: address.from, to: address.to, filter: address.filter, page: null })
                }
              >
                {label}
              </SidebarItem>
            ))}
          </SidebarSection>
        </Sidebar>
      }
      content="page"
      windowState={settings.window}
    >
      <Stack gap="lg">
        <FilterBar
          aria-label="Filters"
          fields={fields}
          value={filters}
          onValueChange={(next) => ask({ filter: filtersToText(next) || null, page: null })}
          end={
            <Stack direction="row" gap="xs" align="center" justify="end" wrap>
              {look?.id === 'all' ? null : (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => ask({ range: null, from: null, to: null, filter: null, page: null })}
                >
                  Show everything
                </Button>
              )}
              <Toolbar label="Period and panels">
                {' '}
                <Select
                  aria-label="Period"
                  items={[
                    ...(range === 'part' ? [{ value: 'part', label: part }] : []),
                    ...salesPeriods.map(({ id, label }) => ({ value: id, label })),
                  ]}
                  value={range}
                  onValueChange={(id) => {
                    if (id !== 'part') setRange(id);
                  }}
                />
                <ToolbarButton icon={<LayoutDashboard />} pressed={editable} onClick={() => setEditable(!editable)}>
                  Arrange
                </ToolbarButton>
              </Toolbar>
            </Stack>
          }
        />
        <StatGroup label="The period in five numbers">
          {measures.map((one) => (
            <Stat
              key={one.id}
              label={one.label}
              value={answer?.numbers[one.id]}
              format={one.format}
              change={answer ? changeOf(one, answer) : null}
              changeFormat={one.difference}
              period={before}
              better={one.better}
              info={one.info}
              trend={<Sparkline label={null} points={answer?.measures[one.id].now ?? []} />}
              loading={!answer || waits}
              selected={one.id === measure.id}
              onClick={() => setShow(one.id)}
            />
          ))}
        </StatGroup>
        <Board
          answer={answer}
          waits={waits}
          measure={measure}
          before={before}
          filters={filters}
          failed={state === 'failed' && !busy}
          onRetry={() => void retry()}
          editable={editable}
        />
        <Troubles crossings={answer?.troubles ?? []} waits={!answer || waits} />
      </Stack>
      <Palette
        app="analytics"
        open={searching}
        onOpenChange={setSearching}
        commands={[
          {
            label: 'Sales and delays',
            options: [
              {
                id: 'period',
                label: 'Show another period',
                icon: <TimerReset />,
                keywords: ['range', 'days', 'time'],
                commands: salesPeriods.map(({ id, label }) => ({
                  id: `period-${id}`,
                  label,
                  onSelect: () => setRange(id),
                })),
              },
              ...measures.map(({ id, label }) => ({
                id: `show-${id}`,
                label: `Show ${label.toLowerCase()} in the first chart`,
                icon: <ChartSpline />,
                onSelect: () => setShow(id),
              })),
              {
                id: 'arrange',
                label: editable ? 'Stop arranging the panels' : 'Arrange the panels',
                icon: <LayoutDashboard />,
                onSelect: () => setEditable(!editable),
              },
              {
                id: 'everything',
                label: 'Show everything',
                icon: filters.length > 0 ? <FilterX /> : <RotateCcw />,
                disabled: look?.id === 'all',
                onSelect: () => ask({ range: null, from: null, to: null, filter: null, page: null }),
              },
              { id: 'link', label: 'Copy link', icon: <LinkIcon />, onSelect: () => void copyLink() },
            ],
          },
        ]}
      />
    </AppShell>
  );
}
