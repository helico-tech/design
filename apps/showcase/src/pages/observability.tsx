import {
  AppShell,
  type Filter,
  filtersToText,
  Select,
  Sidebar,
  TextField,
  textToFilters,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
} from '@helico-tech/ui';
import { Activity, ChartSpline, FilterX, Radio, ScrollText, Search, Server, TriangleAlert, Waves } from 'lucide-react';
import * as React from 'react';
import { flushSync } from 'react-dom';
import { logStart } from '../data/night-log';
import { pause } from '../data/pause';
import { nightStart, services } from '../data/services';
import { useAddress, useQueryState, useShowcase } from '../settings';
import { AccountMenu } from './parts/account';
import { LineDetails, Log, logFilterFields } from './parts/log-parts';
import { nightNow, spans, useNightClock } from './parts/night';
import { Palette } from './parts/palette';
import { ask, knownFilters, onlyValue } from './parts/question';
import { useSearchKey } from './parts/search-key';
import { Metrics, ServiceDetails, ServiceList } from './parts/service-parts';

const second = 1000;
const minute = 60 * second;

const day = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' });
const fullClock = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', timeStyle: 'medium' });

const writeMinute = (time: number): string => new Date(time).toISOString().slice(0, 16);
const readMinute = (text: string | null): number => (text === null ? Number.NaN : Date.parse(`${text}:00Z`));

/** What people see of the ones that answer for the trouble of this night. */
const troubleFilters: readonly Filter[] = [
  { field: 'level', test: 'is', values: ['error', 'warning'] },
  { field: 'service', test: 'is', values: ['ticket-api', 'ticket-database'] },
];

function NightTime({ heldAt }: { heldAt: number | null }): React.ReactElement {
  const time = useNightClock(heldAt, minute);
  return (
    <span>
      {heldAt === null ? `${day.format(time)}, ${clock.format(time)}` : `Stopped at ${fullClock.format(heldAt)}`}
    </span>
  );
}

const setFilters = (next: readonly Filter[]): void => ask({ filter: filtersToText(next) || null, event: null });
const clearAll = (): void => ask({ filter: null, q: null, from: null, to: null, event: null });

export default function Observability(): React.ReactElement {
  const { settings } = useShowcase();
  const { search } = useAddress();
  const [tab, setTab] = useQueryState('tab', 'metrics');
  const [spanId, setSpan] = useQueryState('span', '15m');
  const [liveText, setLive] = useQueryState('live', 'on');
  // `calm`: a night on which nothing goes wrong.
  const [night] = useQueryState('night', '');
  const [serviceId, setService] = useQueryState('service', '');
  const [lineId, setLine] = useQueryState('event', '');
  const [words, setWords] = useQueryState('q', '');
  const [filterText] = useQueryState('filter', '');
  // What the server does with the log: `failed` and `loading`.
  const [state, setState] = useQueryState('state', '');
  const isLive = liveText !== 'off';
  const [stoppedAt, setStoppedAt] = React.useState<number | null>(null);
  if (isLive && stoppedAt !== null) setStoppedAt(null);
  const heldAt = isLive ? null : (stoppedAt ?? nightStart);
  const [busy, setBusy] = React.useState(false);
  const [searching, setSearching] = React.useState(false);
  const isLog = tab === 'logs';
  const openId = isLog ? lineId : serviceId;
  const [detailsOpen, setDetailsOpen] = React.useState(openId !== '');
  const searchRef = React.useRef<HTMLInputElement>(null);
  useSearchKey(searchRef);

  const calm = night === 'calm';
  const span = spans.find(({ id }) => id === spanId) ?? spans[1];
  const filters = React.useMemo(() => knownFilters(textToFilters(filterText), logFilterFields), [filterText]);
  const query = new URLSearchParams(search);
  const [from, to] = [readMinute(query.get('from')), readMinute(query.get('to'))];
  const hasRange = from >= logStart && to > from;
  const range = React.useMemo<readonly [number, number] | null>(
    () => (hasRange ? [from, to] : null),
    [hasRange, from, to],
  );

  // On a phone they lie over the page. Closed first: a drawer that waits there only opens for a change.
  const show = (id: string, set: (id: string) => void): void => {
    if (id === openId) flushSync(() => setDetailsOpen(false));
    set(id);
    setDetailsOpen(true);
  };
  const toggleLive = (): void => {
    if (isLive) setStoppedAt(Math.floor(nightNow() / second) * second);
    setLive(isLive ? 'off' : 'on');
  };
  const readLog = (wanted: readonly Filter[]): void => {
    setDetailsOpen(false);
    ask({ tab: 'logs', filter: filtersToText(wanted), q: null, from: null, to: null, event: null });
  };
  const readLogOf = (id: string): void => readLog([{ field: 'service', test: 'is', values: [id] }]);
  const openTab = (id: string): void => {
    setDetailsOpen((id === 'logs' ? lineId : serviceId) !== '');
    setTab(id);
  };
  const retry = async (): Promise<void> => {
    setBusy(true);
    await pause(700);
    setBusy(false);
    setState('');
  };

  const nightProps = { calm, heldAt };
  return (
    <AppShell
      product={{ name: 'Veldhaven Ferries', icon: <Waves /> }}
      title="Services"
      subtitle={<NightTime heldAt={heldAt} />}
      breadcrumbs={[
        { label: 'Company', href: '#company', onClick: (event) => event.preventDefault() },
        { label: 'Services' },
      ]}
      search={
        isLog ? (
          <TextField
            ref={searchRef}
            type="search"
            aria-label="Search the log"
            aria-keyshortcuts="/"
            placeholder="Search the log"
            value={words}
            onValueChange={setWords}
          />
        ) : undefined
      }
      account={<AccountMenu app="observability" onCommands={() => setSearching(true)} />}
      views={
        <Toolbar label="Views">
          <ToolbarGroup label="Show">
            <ToolbarButton pressed={!isLog} onClick={() => openTab('metrics')}>
              Metrics
            </ToolbarButton>
            <ToolbarButton pressed={isLog} onClick={() => openTab('logs')}>
              Logs
            </ToolbarButton>
          </ToolbarGroup>
        </Toolbar>
      }
      viewActions={
        <>
          {isLog ? null : (
            <Select
              aria-label="Period"
              items={spans.map(({ id, label }) => ({ value: id, label }))}
              value={span.id}
              onValueChange={setSpan}
            />
          )}
          <ToolbarButton icon={<Radio />} pressed={heldAt === null} onClick={toggleLive}>
            Live
          </ToolbarButton>
        </>
      }
      sidebar={
        <Sidebar label="Services">
          <ServiceList
            {...nightProps}
            selected={
              isLog
                ? (filters.find(({ field, test }) => field === 'service' && test === 'is')?.values[0] ?? '')
                : serviceId
            }
            onSelect={(id) => (isLog ? setFilters(onlyValue(filters, 'service', id)) : show(id, setService))}
          />
        </Sidebar>
      }
      inspector={
        isLog ? (
          <LineDetails
            id={lineId}
            calm={calm}
            onOnly={(field, value) => setFilters(onlyValue(filters, field, value))}
            onRequest={(request) => ask({ q: request, filter: null, from: null, to: null })}
          />
        ) : (
          <ServiceDetails {...nightProps} id={serviceId} onReadLog={readLogOf} />
        )
      }
      inspectorTitle={
        isLog
          ? 'Details of the line'
          : `Details of ${services.find(({ id }) => id === serviceId)?.name ?? 'the service'}`
      }
      inspectorOpen={detailsOpen}
      onInspectorOpenChange={(isOpen) => {
        setDetailsOpen(isOpen);
        // The list goes on with new lines when nobody reads one any more.
        if (!isOpen && isLog) setLine('');
      }}
      content={isLog ? 'flush' : 'page'}
      windowState={settings.window}
    >
      {isLog ? (
        <Log
          {...nightProps}
          words={words}
          filters={filters}
          range={range}
          open={detailsOpen ? lineId : ''}
          failed={state === 'failed' && !busy}
          loading={state === 'loading' || busy}
          onRetry={() => void retry()}
          onFilters={setFilters}
          onRange={(part) => ask({ from: part && writeMinute(part[0]), to: part && writeMinute(part[1]), event: null })}
          onOpen={(id) => show(id, setLine)}
          onClear={clearAll}
        />
      ) : (
        <Metrics
          {...nightProps}
          span={span}
          selected={detailsOpen ? serviceId : ''}
          onSelect={(id) => show(id, setService)}
          onReadTrouble={() => readLog(troubleFilters)}
        />
      )}
      <Palette
        app="observability"
        open={searching}
        onOpenChange={setSearching}
        commands={[
          {
            label: 'Services',
            options: [
              {
                id: 'live',
                label: heldAt === null ? 'Hold the picture' : 'Go on live',
                icon: <Radio />,
                onSelect: toggleLive,
              },
              {
                id: 'trouble',
                label: 'Read what went wrong tonight',
                icon: <TriangleAlert />,
                disabled: calm,
                onSelect: () => readLog(troubleFilters),
              },
              {
                id: 'tab',
                label: isLog ? 'Show the metrics' : 'Show the logs',
                icon: isLog ? <ChartSpline /> : <ScrollText />,
                onSelect: () => openTab(isLog ? 'metrics' : 'logs'),
              },
              ...(isLog
                ? [
                    {
                      id: 'find',
                      label: 'Search the log',
                      icon: <Search />,
                      keys: '/',
                      onSelect: () => searchRef.current?.focus(),
                    },
                    { id: 'clear', label: 'Show all lines', icon: <FilterX />, onSelect: clearAll },
                  ]
                : spans.map(({ id, label }) => ({
                    id: `span-${id}`,
                    label: `Show the ${label.toLowerCase()}`,
                    icon: <Activity />,
                    onSelect: () => setSpan(id),
                  }))),
            ],
          },
          {
            label: 'Read the log of',
            options: services.map(({ id, name }) => ({
              id: `log-${id}`,
              label: name,
              icon: <Server />,
              keywords: ['log', 'lines'],
              onSelect: () => readLogOf(id),
            })),
          },
        ]}
      />
    </AppShell>
  );
}
