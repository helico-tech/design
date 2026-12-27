import {
  AppShell,
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  DescriptionList,
  EmptyState,
  FilterBar,
  type FilterField,
  filtersToText,
  FormattedNumber,
  Link,
  Meter,
  RelativeTime,
  SidePanel,
  Sidebar,
  SidebarItem,
  SidebarSection,
  Stack,
  passesFilters,
  type StatusProps,
  Table,
  type TableColumn,
  type TableSort,
  Tabs,
  Text,
  TextField,
  textToFilters,
  ToolbarButton,
} from '@helico-tech/ui';
import { SplitView } from '@helico-tech/ui/split-view';
import {
  Anchor,
  CalendarClock,
  CircleSlash,
  Clock,
  Construction,
  FilterX,
  Fuel,
  ListFilter,
  RefreshCw,
  Sailboat,
  Search,
  Ship,
  TriangleAlert,
  Waves,
} from 'lucide-react';
import * as React from 'react';
import { crew, ports, ships as ferries, today } from '../data/ferries';
import { fleet, type FleetShip, isDue, needsHelp } from '../data/fleet';
import { euros } from '../data/formats';
import { pause } from '../data/pause';
import { plainWords } from '../data/plain-words';
import { followLink, useQueryState, useShowcase } from '../settings';
import { AccountMenu, addressOfApp } from './parts/account';
import { Palette } from './parts/palette';
import { useSearchKey } from './parts/search-key';
import { ShipStatus, states } from './parts/ship-link';

const ranks = Object.keys(states);

/** The groups in the sidebar. The id is what the address says. */
const groups: readonly { id: string; name: string; icon: React.ReactElement; has: (ship: FleetShip) => boolean }[] = [
  { id: 'all', name: 'All ships', icon: <Ship />, has: () => true },
  { id: 'help', name: 'Needs help', icon: <TriangleAlert />, has: needsHelp },
  { id: 'late', name: 'Late', icon: <Clock />, has: ({ state }) => state === 'late' },
  { id: 'sea', name: 'At sea', icon: <Sailboat />, has: ({ state }) => state === 'sea' },
  { id: 'berth', name: 'At berth', icon: <Anchor />, has: ({ state }) => state === 'berth' },
  { id: 'dock', name: 'Dry dock', icon: <Construction />, has: ({ state }) => state === 'dock' },
  { id: 'retired', name: 'Out of service', icon: <CircleSlash />, has: ({ state }) => state === 'retired' },
];

const wholeEuros: Intl.NumberFormatOptions = { ...euros, maximumFractionDigits: 0 };
/** The year only when it is not the one of today, which leaves the columns their room. */
const shortDay = (day: string): Intl.DateTimeFormatOptions => ({
  day: 'numeric',
  month: 'short',
  year: day.startsWith('2026') ? undefined : 'numeric',
});
const longDay: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };

const sumOf = (ships: readonly FleetShip[], of: (ship: FleetShip) => number | null): number =>
  ships.reduce((sum, ship) => sum + (of(ship) ?? 0), 0);
const idOf = ({ id }: FleetShip): string => id;

const columns: readonly TableColumn<FleetShip>[] = [
  {
    id: 'name',
    header: 'Ship',
    cell: ({ name }) => name,
    sortBy: ({ name }) => name,
    rowHeader: true,
    footer: (ships) => (ships.length === 1 ? '1 ship' : `${ships.length} ships`),
  },
  {
    id: 'status',
    header: 'Status',
    cell: (ship) => <ShipStatus ship={ship} />,
    // Among the late ones the latest first.
    sortBy: ({ state, delay }) => ranks.indexOf(state) * 1000 - delay,
    aside: true,
    width: 'fit',
  },
  {
    id: 'position',
    header: 'Position',
    cell: ({ position }) => position ?? <FormattedNumber value={null} />,
    sortBy: ({ position }) => position,
    // The details say it too.
    hideBelow: 'md',
  },
  {
    id: 'load',
    header: 'Load',
    cell: ({ load }) =>
      load ? <Meter aria-label="Load" size="sm" value={load.value} max={load.max} /> : <FormattedNumber value={null} />,
    sortBy: ({ load }) => load && load.value / load.max,
  },
  {
    id: 'crew',
    header: 'Crew',
    cell: (ship) => <FormattedNumber value={ship.crew} />,
    sortBy: (ship) => ship.crew,
    align: 'end',
    hideBelow: 'lg',
    footer: (ships) => <FormattedNumber value={sumOf(ships, (ship) => ship.crew)} />,
  },
  {
    id: 'inspected',
    header: 'Inspected',
    cell: ({ inspected }) => <RelativeTime date={inspected} mode="date" format={shortDay(inspected)} timeZone="UTC" />,
    sortBy: ({ inspected }) => inspected,
    align: 'end',
    hideBelow: 'lg',
  },
  {
    id: 'cost',
    header: 'Cost',
    cell: ({ cost }) => <FormattedNumber value={cost} format={wholeEuros} />,
    sortBy: ({ cost }) => cost,
    align: 'end',
    hideBelow: 'lg',
    footer: (ships) => <FormattedNumber value={sumOf(ships, ({ cost }) => cost)} format={wholeEuros} />,
  },
];

const choices = (values: readonly string[]): { value: string; label: string }[] =>
  values.map((value) => ({ value, label: value }));
const filterFields: readonly FilterField[] = [
  { id: 'home', label: 'Home port', icon: <Anchor />, kind: 'choice', items: choices(ports), tests: ['is', 'isNot'] },
  {
    id: 'kind',
    label: 'Kind',
    icon: <Ship />,
    kind: 'choice',
    items: choices([...new Set(fleet.map(({ kind }) => kind))].toSorted()),
    tests: ['is', 'isNot'],
  },
  {
    id: 'inspection',
    label: 'Inspection',
    icon: <CalendarClock />,
    kind: 'choice',
    items: [
      { value: 'overdue', label: 'Overdue' },
      { value: 'fine', label: 'In order' },
    ],
    tests: ['is'],
  },
  {
    id: 'fuel',
    label: 'Fuel',
    icon: <Fuel />,
    kind: 'number',
    format: (value) => `${value}%`,
    tests: ['less', 'more', 'empty'],
  },
];
const valueOf = (ship: FleetShip, field: string): number | string | null => {
  if (field === 'inspection') return isDue(ship) ? 'overdue' : 'fine';
  if (field === 'fuel') return ship.fuel === null ? null : Math.round(ship.fuel * 100);
  return field === 'home' ? ship.home : ship.kind;
};

const rowStatus = ({ state }: FleetShip): StatusProps | undefined => {
  if (state === 'retired') return { struck: states.retired.text };
  if (state === 'broken' || state === 'silent') return { tone: 'danger' };
  return state === 'late' ? { tone: 'warning' } : undefined;
};

/** In the address the column, with a minus when the highest comes first. */
const readSort = (text: string): TableSort => ({
  column: text.replace('-', ''),
  direction: text.startsWith('-') ? 'descending' : 'ascending',
});
const writeSort = ({ column, direction }: TableSort): string => (direction === 'descending' ? `-${column}` : column);

function ShipDetails({ ship }: { ship: FleetShip }): React.ReactElement {
  const { load, fuel, inspected, crewNeeded, kind } = ship;
  const others = crew.filter((name) => name !== ship.captain).slice(ship.name.length % 4);
  const onDeparturesBoard = ferries.some(({ name }) => name === ship.name);
  return (
    <Stack gap="lg">
      <Stack gap="sm">
        <Stack direction="row" gap="md" align="center">
          <Avatar name={ship.name} shape="square" size="lg" color="auto" decorative />
          <ShipStatus ship={ship} />
        </Stack>
        {ship.notice ? <Text tone="secondary">{ship.notice}</Text> : null}
        {onDeparturesBoard ? (
          <Text>
            <Link href={addressOfApp('departures', { q: ship.name })} onClick={followLink}>
              Crossings of today
            </Link>
          </Text>
        ) : null}
      </Stack>
      <Tabs
        key={ship.id}
        label={`About ${ship.name}`}
        items={[
          {
            value: 'now',
            label: 'Now',
            panel: (
              <Stack gap="lg">
                {load ? (
                  <Meter
                    label={kind === 'Freighter' ? 'Cargo in tonnes' : 'Passengers'}
                    value={load.value}
                    max={load.max}
                    showValue="total"
                  />
                ) : null}
                {fuel === null ? null : (
                  <Meter
                    label="Fuel"
                    value={fuel * 100}
                    limits={{ warning: 30, danger: 15 }}
                    message={fuel <= 0.3 ? 'Take fuel before the next trip' : undefined}
                  />
                )}
                <DescriptionList
                  items={[
                    { label: 'Position', value: ship.position },
                    { label: 'Built', value: String(ship.built) },
                    { label: 'Cost in December', value: <FormattedNumber value={ship.cost} format={wholeEuros} /> },
                  ]}
                />
              </Stack>
            ),
          },
          {
            value: 'crew',
            label: 'Crew',
            count: ship.crew,
            panel: (
              <Stack gap="md">
                <AvatarGroup label="People on duty" people={[ship.captain, ...others].map((name) => ({ name }))} />
                <DescriptionList
                  items={[
                    { label: 'Captain', value: <bdi>{ship.captain}</bdi> },
                    { label: 'On board', value: <FormattedNumber value={ship.crew} /> },
                    { label: 'Needed', value: <FormattedNumber value={crewNeeded} /> },
                  ]}
                />
              </Stack>
            ),
          },
          {
            value: 'service',
            label: 'Service',
            icon: isDue(ship) ? <CalendarClock aria-label="Overdue" /> : undefined,
            panel: (
              <DescriptionList
                items={[
                  {
                    label: 'Last inspection',
                    value: <RelativeTime date={inspected} mode="date" format={longDay} timeZone="UTC" />,
                  },
                  { label: 'Every', value: '12 months' },
                  { label: 'Now', value: isDue(ship) ? <Badge tone="warning">Overdue</Badge> : 'In order' },
                ]}
              />
            ),
          },
        ]}
      />
    </Stack>
  );
}

export default function Fleet(): React.ReactElement {
  const { settings } = useShowcase();
  const [query, setQuery] = useQueryState('q', '');
  const [groupId, setGroup] = useQueryState('status', 'all');
  const [filter, setFilter] = useQueryState('filter', '');
  const [sort, setSort] = useQueryState('sort', 'name');
  const [shipId, setShipId] = useQueryState('ship', '');
  // What the server says. In the address, so that each case has a link: `loading`, `failed` and `empty`.
  const [state, setState] = useQueryState('state', '');
  const [busy, setBusy] = React.useState(false);
  const [searching, setSearching] = React.useState(false);
  const searchRef = React.useRef<HTMLInputElement>(null);
  useSearchKey(searchRef);

  const group = groups.find(({ id }) => id === groupId) ?? groups[0]!;
  const words = plainWords(query);
  // An old link can have a filter that is not there any more.
  const filters = textToFilters(filter).filter(({ field }) => filterFields.some(({ id }) => id === field));
  const all = state === '' ? fleet : [];
  // The numbers in the sidebar follow the other filters, so nobody opens an empty group by surprise.
  const others = all.filter(
    (ship) =>
      passesFilters(filters, (field) => valueOf(ship, field)) &&
      plainWords(`${ship.name} ${ship.position ?? ''} ${ship.captain}`).includes(words),
  );
  const found = others.filter(group.has);
  const ship = all.find(({ id }) => id === shipId);
  const isLoading = busy || state === 'loading';

  const load = async (): Promise<void> => {
    setBusy(true);
    await pause(700);
    setBusy(false);
    setState('');
  };
  const clearAll = (): void => {
    setGroup('all');
    setFilter('');
    setQuery('');
  };
  const isNarrowed = group.id !== 'all' || filters.length > 0 || words !== '';

  let count = `${found.length} of ${all.length} ships`;
  if (isLoading) count = 'Loading…';
  else if (state === 'failed') count = 'Not available';
  else if (!isNarrowed) count = all.length === 0 ? 'No ships' : `${all.length} ships, ${today}`;

  let content: React.ReactElement;
  if (state === 'failed' && !busy) {
    content = (
      <EmptyState kind="error" title="The ships do not answer" onRetry={() => void load()}>
        The connection with the harbour office is gone. The ships still sail, but we cannot show where they are.
      </EmptyState>
    );
  } else {
    content = (
      <Table
        label="Ships"
        columns={columns}
        rows={found}
        getRowId={idOf}
        sort={readSort(sort)}
        onSortChange={(next) => setSort(writeSort(next))}
        onRowPress={({ id }) => setShipId(id)}
        selected={shipId}
        rowStatus={rowStatus}
        rowHeight="sm"
        loading={isLoading}
        empty={
          all.length === 0 ? (
            <EmptyState icon={<Ship />} title="No ships yet">
              When the harbour office adds a ship, it stands here a minute later.
            </EmptyState>
          ) : (
            <EmptyState
              kind="no-results"
              title="No ship fits all of this"
              actions={<Button onClick={clearAll}>Show all ships</Button>}
            >
              Take one of the filters away, or search for a name, a place or a captain.
            </EmptyState>
          )
        }
      />
    );
  }

  return (
    <AppShell
      product={{ name: 'Veldhaven Ferries', icon: <Waves /> }}
      title="Fleet"
      subtitle={<output>{count}</output>}
      breadcrumbs={[
        { label: 'Company', href: '#company', onClick: (event) => event.preventDefault() },
        { label: 'Fleet' },
      ]}
      search={
        <TextField
          ref={searchRef}
          type="search"
          aria-label="Search ships"
          aria-keyshortcuts="/"
          placeholder="Search ships"
          value={query}
          onValueChange={setQuery}
        />
      }
      account={<AccountMenu app="fleet" onCommands={() => setSearching(true)} />}
      actions={
        <ToolbarButton icon={<RefreshCw />} loading={isLoading} onClick={() => void load()}>
          Refresh
        </ToolbarButton>
      }
      sidebar={
        <Sidebar label="Ships">
          <SidebarSection title="Ships">
            {groups.map(({ id, name, icon, has }) => (
              <SidebarItem
                key={id}
                icon={icon}
                selected={id === group.id}
                badge={others.filter(has).length || undefined}
                onClick={() => setGroup(id)}
              >
                {name}
              </SidebarItem>
            ))}
          </SidebarSection>
        </Sidebar>
      }
      content="flush"
      windowState={settings.window}
    >
      <SplitView
        storageKey="veldhaven:fleet"
        shown={ship ? 'ship' : 'list'}
        onShownChange={() => setShipId('')}
        panes={[
          {
            id: 'list',
            label: 'The ships',
            min: 320,
            header: (
              <FilterBar
                aria-label="Filters"
                fields={filterFields}
                value={filters}
                onValueChange={(next) => setFilter(filtersToText(next))}
              />
            ),
            children: content,
          },
          ship && {
            id: 'ship',
            label: 'The open ship',
            size: 'md',
            min: 260,
            flush: true,
            children: (
              <SidePanel
                open
                onClose={() => setShipId('')}
                title={ship.name}
                description={`${ship.kind} of ${ship.home}`}
              >
                <ShipDetails ship={ship} />
              </SidePanel>
            ),
          },
        ]}
      />
      <Palette
        app="fleet"
        open={searching}
        onOpenChange={setSearching}
        commands={[
          {
            label: 'Fleet',
            options: [
              { id: 'refresh', label: 'Refresh', icon: <RefreshCw />, onSelect: () => void load() },
              {
                id: 'find',
                label: 'Search ships',
                icon: <Search />,
                keys: '/',
                onSelect: () => searchRef.current?.focus(),
              },
              {
                id: 'show',
                label: 'Show only',
                icon: <ListFilter />,
                keywords: ['filter', 'status'],
                commands: groups.map(({ id, name, icon }) => ({
                  id: `show-${id}`,
                  label: name,
                  icon,
                  onSelect: () => setGroup(id),
                })),
              },
              {
                id: 'clear',
                label: 'Clear all filters',
                icon: <FilterX />,
                disabled: !isNarrowed,
                onSelect: clearAll,
              },
            ],
          },
          {
            label: 'Ships',
            options: all.map((one) => ({
              id: `ship-${one.id}`,
              label: one.name,
              description: states[one.state].text,
              keywords: [one.captain, one.home],
              icon: <Ship />,
              onSelect: () => setShipId(one.id),
            })),
          },
        ]}
      />
    </AppShell>
  );
}
