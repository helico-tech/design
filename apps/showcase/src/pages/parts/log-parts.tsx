import {
  Button,
  CodeBlock,
  DescriptionList,
  EmptyState,
  type FacetChoices,
  FacetList,
  type Filter,
  FilterBar,
  type FilterField,
  FormattedNumber,
  RelativeTime,
  Stack,
  type Status,
  StatusBar,
  StatusBarItem,
  StatusIcon,
  type StatusProps,
  Text,
} from '@helico-tech/ui';
import { Histogram } from '@helico-tech/ui/chart';
import { SplitView } from '@helico-tech/ui/split-view';
import { DataTable, type DataTableColumn } from '@helico-tech/ui/table';
import { CircleDot, Gauge, MapPin, ScrollText, Server } from 'lucide-react';
import * as React from 'react';
import { milliseconds } from '../../data/formats';
import {
  answers,
  askLog,
  levels,
  lineOf,
  type LogField,
  logFields,
  type LogLine,
  type LogQuestion,
  places,
  traceOf,
} from '../../data/night-log';
import { services } from '../../data/services';
import { nightNow } from './night';

const second = 1000;

export const logFilterFields: readonly FilterField[] = [
  {
    id: 'level',
    label: 'Level',
    icon: <Gauge />,
    kind: 'choice',
    tests: ['is', 'isNot'],
    items: levels.map(({ id, label }) => ({ value: id, label })),
  },
  {
    id: 'service',
    label: 'Service',
    icon: <Server />,
    kind: 'choice',
    tests: ['is', 'isNot'],
    items: services.map(({ id, name }) => ({ value: id, label: name })),
  },
  {
    id: 'place',
    label: 'Place',
    icon: <MapPin />,
    kind: 'choice',
    tests: ['is', 'isNot'],
    items: places.map(({ id, label }) => ({ value: id, label })),
  },
  {
    id: 'answer',
    label: 'Answer',
    icon: <CircleDot />,
    kind: 'choice',
    tests: ['is', 'isNot'],
    items: answers.map(({ id, label }) => ({ value: id, label })),
  },
];

/** The list at the side and the row of filters are two ways to say the same. */
const choicesOf = (filters: readonly Filter[]): FacetChoices => {
  const all = (field: string, test: string): string[] =>
    filters.flatMap((one) => (one.field === field && one.test === test ? one.values : []));
  return Object.fromEntries(
    logFields.map((field) => [field, { include: all(field, 'is'), exclude: all(field, 'isNot') }]),
  );
};
const filtersOf = (choices: FacetChoices): readonly Filter[] =>
  logFields.flatMap((field) => {
    const { include = [], exclude = [] } = choices[field] ?? {};
    return [
      ...(include.length > 0 ? [{ field, test: 'is' as const, values: include }] : []),
      ...(exclude.length > 0 ? [{ field, test: 'isNot' as const, values: exclude }] : []),
    ];
  });

const signs: readonly Status[] = ['failed', 'late', 'ok', 'off'];

function Level({ line: { level } }: { line: LogLine }): React.ReactElement {
  const { label } = levels[level]!;
  // Nearly all lines say that all is well, and a sign at each of them would hide the others.
  return level > 1 ? <Text tone="secondary">{label}</Text> : <StatusIcon status={signs[level]!}>{label}</StatusIcon>;
}

const exact: Intl.DateTimeFormatOptions = {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  fractionalSecondDigits: 3,
};

const columns: readonly DataTableColumn<LogLine>[] = [
  {
    id: 'time',
    header: 'Time',
    cell: ({ time }) => <RelativeTime date={time} mode="date" format={exact} timeZone="UTC" />,
    sortBy: ({ time }) => time,
    rowHeader: true,
    size: 148,
  },
  { id: 'level', header: 'Level', cell: (line) => <Level line={line} />, size: 104, aside: true },
  { id: 'service', header: 'Service', cell: ({ service }) => services[service]!.name, size: 150 },
  {
    id: 'text',
    header: 'Message',
    // A line of 40 kB would make each step of scrolling slow. All of it is in the details.
    cell: ({ text }) => (text.length > 400 ? `${text.slice(0, 400)}…` : text),
    size: 260,
    grow: true,
  },
  {
    id: 'code',
    header: 'Code',
    cell: ({ code }) => (code === null ? null : String(code)),
    align: 'end',
    size: 76,
    hideInBlocks: true,
  },
  {
    id: 'took',
    header: 'Took',
    cell: ({ took }) => (took === null ? null : <FormattedNumber value={took} format={milliseconds} />),
    sortBy: ({ took }) => took,
    align: 'end',
    size: 100,
    hideInBlocks: true,
  },
];
const lineId = ({ id }: LogLine): string => id;
const rowStatus = ({ level }: LogLine): StatusProps | undefined =>
  level === 0 ? { tone: 'danger' } : level === 1 ? { tone: 'warning' } : undefined;

/** From the bottom to the top: what matters stands on the line, where people can compare it. */
const histogramLevels = [
  { level: 0, color: 'danger' },
  { level: 1, color: 'warning' },
  { level: 2, color: 'gray' },
  { level: 3, color: 'gray' },
] as const;

interface LogProps {
  words: string;
  filters: readonly Filter[];
  range: readonly [from: number, to: number] | null;
  calm: boolean;
  heldAt: number | null;
  /** The line that is open. */
  open: string;
  failed: boolean;
  loading: boolean;
  onRetry: () => void;
  onFilters: (filters: readonly Filter[]) => void;
  onRange: (range: readonly [from: number, to: number] | null) => void;
  onOpen: (id: string) => void;
  onClear: () => void;
}

/**
 * The end of what shows. New lines come in by themselves at the top of the list. When people have scrolled away from it, read
 * a line or look at a part of the time, nothing moves, and a button says how many wait.
 */
function useEnd(heldAt: number | null, isReading: boolean): { until: number; wait: number; take: () => void } {
  const [until, setUntil] = React.useState(() => Math.floor((heldAt ?? nightNow()) / second) * second);
  const [now, setNow] = React.useState(until);
  const isHeld = heldAt !== null;
  React.useEffect(() => {
    if (isHeld) return;
    const timer = setInterval(() => {
      const time = Math.floor(nightNow() / second) * second;
      setNow(time);
      if (!isReading) setUntil(time);
    }, second);
    return () => clearInterval(timer);
  }, [isHeld, isReading]);
  return { until, wait: Math.max(until, now), take: () => setUntil(now) };
}

export function Log({
  words,
  filters,
  range,
  calm,
  heldAt,
  open,
  failed,
  loading,
  onRetry,
  onFilters,
  onRange,
  onOpen,
  onClear,
}: LogProps): React.ReactElement {
  const [isAtTop, setAtTop] = React.useState(true);
  const table = React.useRef<HTMLDivElement>(null);
  const { until, wait, take } = useEnd(heldAt, !isAtTop || open !== '' || range !== null);
  // The field shows each letter at once, and the list comes a moment later.
  const wanted = React.useDeferredValue(words);
  const question = React.useMemo<LogQuestion>(
    () => ({ words: wanted, filters, range, until, calm }),
    [wanted, filters, range, until, calm],
  );
  const answer = React.useMemo(() => askLog(question), [question]);
  // The service with the most lines first, as it was when people asked: the list does not move for each new line.
  const asked = React.useMemo(() => ({ words: wanted, filters, range }), [wanted, filters, range]);
  const byLines = (): readonly number[] =>
    answer.counts.service
      .map((_, index) => index)
      .toSorted((one, other) => answer.counts.service[other]! - answer.counts.service[one]!);
  const [order, setOrder] = React.useState(() => ({ asked, places: byLines() }));
  if (order.asked !== asked) setOrder({ asked, places: byLines() });
  const fresh = React.useMemo(
    () => (wait > until ? askLog({ ...question, range: [until, wait], until: wait }).lines.length : 0),
    [question, until, wait],
  );
  const facets = logFields.map((field: LogField) => {
    const { label, items = [] } = logFilterFields.find(({ id }) => id === field)!;
    const values = items.map(({ value, label: name }, index) => ({
      value,
      label: name,
      count: failed ? null : answer.counts[field][index]!,
    }));
    return {
      id: field,
      label,
      searchable: field === 'service',
      values: field === 'service' ? order.places.map((index) => values[index]!) : values,
    };
  });
  // The row of filters has a button of its own that takes away the filters.
  const isAsking = words.trim() !== '' || range !== null;
  const count = answer.lines.length;

  return (
    <SplitView
      defaultShown="lines"
      defaultLayout={{ sizes: { facets: 230 } }}
      storageKey="veldhaven:log"
      panes={[
        {
          id: 'facets',
          label: 'Filters',
          size: 'sm',
          collapsible: true,
          children: (
            <FacetList
              facets={facets}
              value={choicesOf(filters)}
              onValueChange={(choices) => onFilters(filtersOf(choices))}
              shown={8}
            />
          ),
        },
        {
          id: 'lines',
          label: 'Lines',
          min: 320,
          flush: true,
          header: (
            <Stack gap="sm">
              <FilterBar
                aria-label="Filters that are on"
                fields={logFilterFields}
                value={filters}
                onValueChange={onFilters}
                end={
                  isAsking ? (
                    <Button size="sm" variant="ghost" onClick={onClear}>
                      Show all lines
                    </Button>
                  ) : undefined
                }
              />
              <Histogram
                label="Lines a minute"
                height={96}
                legend="none"
                unit="time"
                title="Minute"
                edges={answer.edges}
                status={failed ? 'empty' : loading ? 'loading' : 'ready'}
                empty={<Text tone="secondary">No numbers</Text>}
                series={histogramLevels.map(({ level, color }) => ({
                  id: levels[level].id,
                  label: levels[level].label,
                  color,
                  counts: answer.buckets[level]!,
                }))}
                range={range}
                onRangeChange={onRange}
              />
            </Stack>
          ),
          children: (
            <DataTable
              ref={table}
              label="Lines of the log"
              columns={columns}
              rows={failed ? [] : answer.lines}
              getRowId={lineId}
              rowHeight="sm"
              fill
              loading={loading}
              current={open || null}
              onRowPress={({ id }) => onOpen(id)}
              rowStatus={rowStatus}
              onScrollCapture={({ target }) => setAtTop((target as HTMLElement).scrollTop < 4)}
              empty={
                failed ? (
                  <EmptyState kind="error" title="The log does not answer" onRetry={onRetry}>
                    The services go on, and what they write is kept.
                  </EmptyState>
                ) : (
                  <EmptyState
                    kind="no-results"
                    title="No line has all of this"
                    actions={<Button onClick={onClear}>Show all lines</Button>}
                  >
                    Take one of the filters away, or look at a longer time.
                  </EmptyState>
                )
              }
            />
          ),
          footer: (
            <StatusBar
              label="About these lines"
              start={
                <>
                  <StatusBarItem icon={<ScrollText />}>
                    {failed ? 'Not available' : `${count.toLocaleString('en-GB')} ${count === 1 ? 'line' : 'lines'}`}
                  </StatusBarItem>
                  {fresh > 0 ? (
                    <StatusBarItem
                      onClick={() => {
                        take();
                        table.current?.querySelector('[role="grid"]')?.parentElement?.scrollTo(0, 0);
                      }}
                    >
                      {fresh === 1 ? 'Show 1 new line' : `Show ${fresh.toLocaleString('en-GB')} new lines`}
                    </StatusBarItem>
                  ) : null}
                </>
              }
              end={
                <StatusBarItem>
                  {range ? 'A part of the night' : heldAt === null ? 'Newest first' : 'Stopped'}
                </StatusBarItem>
              }
            />
          ),
        },
      ]}
    />
  );
}

interface LineDetailsProps {
  id: string;
  calm: boolean;
  /** Adds a filter, or looks for a request. */
  onOnly: (field: LogField, value: string) => void;
  onRequest: (request: string) => void;
}

const wholeTime: Intl.DateTimeFormatOptions = { ...exact, day: 'numeric', month: 'long' };

export function LineDetails({ id, calm, onOnly, onRequest }: LineDetailsProps): React.ReactElement {
  const line = lineOf(id, nightNow(), calm);
  if (!line) {
    return (
      <EmptyState size="sm" icon={<ScrollText />} title="No line is open">
        Press a line to read all of it.
      </EmptyState>
    );
  }
  const { level, service, place, code, took, text, time, request } = line;
  const own = services[service]!;
  return (
    <Stack gap="lg">
      <Stack gap="xs">
        <StatusIcon status={signs[level]!}>{levels[level]!.label}</StatusIcon>
        {text.length > 400 ? <CodeBlock code={text} title="40 kB in one line" wrap /> : <Text>{text}</Text>}
      </Stack>
      <DescriptionList
        items={[
          { label: 'Time', value: <RelativeTime date={time} mode="date" format={wholeTime} timeZone="UTC" /> },
          { label: 'Service', value: own.name },
          { label: 'Version', value: own.version },
          { label: 'Place', value: places[place]!.label },
          { label: 'Code', value: code === null ? null : String(code) },
          { label: 'Took', value: took === null ? null : <FormattedNumber value={took} format={milliseconds} /> },
          { label: 'Request', value: <Text variant="code">{request}</Text> },
        ]}
      />
      {level === 0 ? <CodeBlock code={traceOf(line)} title="Where it went wrong" wrap /> : null}
      <Stack gap="sm" align="start">
        <Button onClick={() => onOnly('service', own.id)}>{`Only ${own.name}`}</Button>
        <Button onClick={() => onRequest(request)}>Only this request</Button>
      </Stack>
    </Stack>
  );
}
