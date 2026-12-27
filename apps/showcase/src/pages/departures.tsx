import {
  AppShell,
  Badge,
  Banner,
  Button,
  Card,
  Collapsible,
  ConfirmDialog,
  DescriptionList,
  Dialog,
  DialogClose,
  EmptyState,
  Field,
  FormattedNumber,
  FormSection,
  MenuItem,
  MenuSeparator,
  Meter,
  RelativeTime,
  Select,
  Sidebar,
  SidebarItem,
  type SidebarItemProps,
  SidebarSection,
  Stack,
  type Status,
  StatusIcon,
  type StatusProps,
  Table,
  type TableColumn,
  Text,
  TextField,
  toast,
  type Tone,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSeparator,
} from '@helico-tech/ui';
import {
  Anchor,
  ArrowDownUp,
  CalendarX2,
  List,
  ListTree,
  Megaphone,
  Plus,
  Printer,
  Ship,
  TriangleAlert,
  Waves,
} from 'lucide-react';
import * as React from 'react';
import { flushSync } from 'react-dom';
import {
  crew,
  type Crossing,
  type CrossingStatus,
  crossings,
  departed,
  logs,
  ports,
  ships,
  today,
} from '../data/ferries';
import { plainWords } from '../data/plain-words';
import { useQueryState, useShowcase } from '../settings';
import { AccountMenu } from './parts/account';
import { Palette } from './parts/palette';
import { ShipLink } from './parts/ship-link';
import { useNarrow } from './parts/use-narrow';

const options = (names: readonly string[]): { value: string; label: string }[] =>
  names.map((name) => ({ value: name, label: name }));

const statuses: Record<CrossingStatus, { sign: Status; tone?: Tone; text: string }> = {
  boarding: { sign: 'active', text: 'Boarding' },
  cancelled: { sign: 'cancelled', tone: 'danger', text: 'Cancelled' },
  delayed: { sign: 'late', text: 'Delayed' },
  departed: { sign: 'done', text: 'Departed' },
  onTime: { sign: 'ok', text: 'On time' },
};

const sidebarTones: Partial<Record<CrossingStatus, SidebarItemProps['tone']>> = {
  cancelled: 'danger',
  delayed: 'warning',
};

const nameOf = ({ time, to }: Crossing): string => `${time} ${to}`;

function describe({ status, delay, berth }: Crossing): string {
  if (status === 'delayed') return `${delay} minutes late, berth ${berth}`;
  return `${statuses[status].text}, berth ${berth}`;
}

function CrossingStatusIcon({ crossing: { status, delay } }: { crossing: Crossing }): React.ReactElement {
  const { sign, tone, text } = statuses[status];
  return (
    <StatusIcon status={sign} tone={tone}>
      {status === 'delayed' ? `${delay} min late` : text}
    </StatusIcon>
  );
}

const shipOf = ({ ship }: Crossing): { passengers: number; cars: number } =>
  ships.find(({ name }) => name === ship) ?? { passengers: 0, cars: 0 };
/** Nobody can change it any more. */
const isFinal = ({ status }: Crossing): boolean => status === 'cancelled' || status === 'departed';
const idOf = ({ id }: Crossing): string => id;

/** All times are those of the harbour, so none of them is moved to the zone of the reader. */
const clock: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };

const columns: readonly TableColumn<Crossing>[] = [
  {
    id: 'time',
    header: 'Time',
    cell: ({ time }) => <RelativeTime date={`2026-12-26T${time}:00Z`} mode="date" format={clock} timeZone="UTC" />,
    sortBy: ({ time }) => time,
    rowHeader: true,
    width: 'fit',
  },
  {
    id: 'to',
    header: 'Destination',
    cell: ({ to }) => to,
    sortBy: ({ to }) => to,
    width: 'fit',
    footer: (rows) => (rows.length === 1 ? '1 crossing' : `${rows.length} crossings`),
  },
  { id: 'ship', header: 'Ship', cell: ({ ship }) => ship, sortBy: ({ ship }) => ship, hideBelow: 'md', width: 'fit' },
  { id: 'berth', header: 'Berth', cell: ({ berth }) => berth, align: 'end', hideBelow: 'md', width: 'fit' },
  {
    id: 'load',
    header: 'Load',
    cell: (crossing) => (
      <Meter aria-label="Load" value={crossing.passengers} max={shipOf(crossing).passengers} showValue="total" />
    ),
    sortBy: (crossing) => crossing.passengers / shipOf(crossing).passengers,
    footer: (rows) => (
      <>
        <FormattedNumber value={rows.reduce((sum, { passengers }) => sum + passengers, 0)} /> booked
      </>
    ),
  },
  {
    id: 'status',
    header: 'Status',
    cell: (crossing) => <CrossingStatusIcon crossing={crossing} />,
    aside: true,
    width: 'fit',
  },
];

const rowStatus = ({ status }: Crossing): StatusProps | undefined => {
  if (status === 'cancelled') return { tone: 'danger', struck: statuses.cancelled.text };
  return status === 'delayed' ? { tone: 'warning' } : undefined;
};

function CrossingDetails({ crossing }: { crossing: Crossing }): React.ReactElement {
  const { passengers, cars } = shipOf(crossing);
  const isFull = crossing.passengers >= passengers * 0.9;
  return (
    <Stack gap="lg">
      <Stack gap="xs">
        <Stack direction="row" gap="sm" align="center" justify="between" wrap>
          <CrossingStatusIcon crossing={crossing} />
          <Badge appearance="outline">{`Berth ${crossing.berth}`}</Badge>
        </Stack>
        {crossing.notice ? <Text tone="secondary">{crossing.notice}</Text> : null}
      </Stack>
      <Collapsible title="Load" defaultOpen>
        <Stack gap="md">
          <Meter
            label="Passengers"
            value={crossing.passengers}
            max={passengers}
            showValue="total"
            tone={isFull ? 'warning' : 'neutral'}
            message={isFull ? 'Almost full' : undefined}
          />
          {cars > 0 ? (
            <Meter label="Cars" value={crossing.cars} max={cars} showValue="total" />
          ) : (
            <Text tone="secondary">{crossing.ship} has no car deck.</Text>
          )}
        </Stack>
      </Collapsible>
      <Collapsible title="On the bridge" defaultOpen>
        <DescriptionList
          items={[
            { label: 'Ship', value: <ShipLink name={crossing.ship} /> },
            { label: 'Captain', value: <bdi>{crossing.captain}</bdi> },
            { label: 'Wind', value: 'Force 5, south-west' },
          ]}
        />
      </Collapsible>
    </Stack>
  );
}

function CrossingForm({
  crossing,
  onSave,
}: {
  crossing: Crossing;
  onSave: (crossing: Crossing) => void;
}): React.ReactElement {
  const [draft, setDraft] = React.useState(crossing);
  const change = (part: Partial<Crossing>): void => setDraft({ ...draft, ...part });
  const changed = JSON.stringify(draft) !== JSON.stringify(crossing);
  const locked = isFinal(crossing);
  const badDelay = !/^\d{1,3}$/.test(String(draft.delay));
  return (
    <Stack gap="xl">
      <FormSection
        title="Crossing"
        description={
          locked
            ? `${statuses[crossing.status].text} crossings cannot be changed.`
            : 'Changes are shown at the berth at once.'
        }
      >
        <Field label="Ship" disabled={locked}>
          <Select
            items={options(ships.map(({ name }) => name))}
            value={draft.ship}
            onValueChange={(ship) => change({ ship })}
          />
        </Field>
        <Field label="Captain" disabled={locked}>
          <Select items={options(crew)} value={draft.captain} onValueChange={(captain) => change({ captain })} />
        </Field>
        <Field label="Berth" disabled={locked}>
          <Select
            items={options(['1', '2', '3', '4'])}
            value={draft.berth}
            onValueChange={(berth) => change({ berth })}
          />
        </Field>
      </FormSection>
      <FormSection
        title="Delay"
        description="Passengers get a message when the delay is longer than 15 minutes."
        footer={
          <Stack direction="row" gap="sm" justify="end">
            <Button disabled={!changed} onClick={() => setDraft(crossing)}>
              Undo changes
            </Button>
            <Button
              variant="primary"
              disabled={!changed || badDelay}
              onClick={() => onSave({ ...draft, status: draft.delay > 0 ? 'delayed' : 'onTime' })}
            >
              Save
            </Button>
          </Stack>
        }
      >
        <Field
          label="Minutes late"
          disabled={locked}
          error={badDelay ? 'Enter a whole number of minutes, from 0 to 999.' : undefined}
        >
          <TextField
            inputMode="numeric"
            value={Number.isNaN(draft.delay) ? '' : String(draft.delay)}
            onValueChange={(text) => change({ delay: Number.parseInt(text, 10) })}
            suffix="min"
          />
        </Field>
        <Field label="Notice" description="Shown on the board and in the app." disabled={locked}>
          <TextField value={draft.notice} onValueChange={(notice) => change({ notice })} />
        </Field>
      </FormSection>
    </Stack>
  );
}

function Log({
  crossing,
  newestFirst,
  onlyMessages,
}: {
  crossing: Crossing;
  newestFirst: boolean;
  onlyMessages: boolean;
}): React.ReactElement {
  const entries = (logs[crossing.id] ?? []).filter(({ message }) => message || !onlyMessages);
  return (
    <FormSection title="Log" description="What the harbour and the crew did for this crossing.">
      {entries.length === 0 ? <EmptyState size="sm" title="Nothing has happened yet" /> : null}
      {(newestFirst ? entries.toReversed() : entries).map(({ time, text, message }) => (
        <Stack key={time} gap="none">
          <Text>{text}</Text>
          <Text variant="caption" tone="secondary">
            {message ? `${time}, sent to passengers` : time}
          </Text>
        </Stack>
      ))}
    </FormSection>
  );
}

function AddCrossing({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (crossing: Crossing) => void;
}): React.ReactElement {
  const [time, setTime] = React.useState('');
  const [to, setTo] = React.useState<string>('Sundholm');
  const [ship, setShip] = React.useState<string>('Noorderlicht');
  const [tried, setTried] = React.useState(false);
  const error = /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? undefined : 'Enter a time such as 21:45.';
  const add = (): void => {
    setTried(true);
    if (error) return;
    onAdd({
      // Two ships may leave at the same time for the same place.
      id: `extra-${Date.now()}`,
      time,
      from: 'Veldhaven',
      to,
      ship,
      berth: '3',
      status: 'onTime',
      delay: 0,
      passengers: 0,
      cars: 0,
      captain: 'Bram Oosterling',
      notice: '',
    });
    setTime('');
    setTried(false);
    onOpenChange(false);
  };
  return (
    <Dialog
      title="Add crossing"
      description={`An extra departure from Veldhaven on ${today}.`}
      open={open}
      onOpenChange={onOpenChange}
      dismissible={false}
      footer={
        <>
          <DialogClose>Cancel</DialogClose>
          <Button variant="primary" onClick={add}>
            Add crossing
          </Button>
        </>
      }
    >
      <Stack>
        <Field label="Departure" required error={tried ? error : undefined}>
          <TextField
            value={time}
            onValueChange={setTime}
            placeholder="21:45"
            onKeyDown={(event) => {
              if (event.key === 'Enter') add();
            }}
          />
        </Field>
        <Field label="Destination">
          <Select items={options(ports.filter((port) => port !== 'Veldhaven'))} value={to} onValueChange={setTo} />
        </Field>
        <Field label="Ship">
          <Select items={options(ships.map(({ name }) => name))} value={ship} onValueChange={setShip} />
        </Field>
      </Stack>
    </Dialog>
  );
}

export default function Departures(): React.ReactElement {
  const { settings } = useShowcase();
  const narrow = useNarrow();
  const [all, setAll] = React.useState<readonly Crossing[]>(() => [...departed, ...crossings]);
  const [openId, setOpenId] = useQueryState('crossing', '1740-sundholm');
  const [query, setQuery] = useQueryState('q', '');
  const [sidebar, setSidebar] = useQueryState('sidebar', 'open');
  const [view, setView] = useQueryState('view', 'plan');
  const [newestFirst, setNewestFirst] = React.useState(false);
  const [onlyMessages, setOnlyMessages] = React.useState(false);
  const [inspectorOpen, setInspectorOpen] = React.useState(true);
  const [stormSeen, setStormSeen] = React.useState(false);
  const [adding, setAdding] = React.useState(false);
  // It stays the same while the question moves away.
  const [doubted, setDoubted] = React.useState<Crossing>();
  const [cancelling, setCancelling] = React.useState(false);
  const [searching, setSearching] = React.useState(false);
  // The crossings that were open, for back and forward.
  const [trail, setTrail] = React.useState({ ids: [openId], index: 0 });

  const crossing = all.find(({ id }) => id === openId) ?? all.find(({ status }) => status !== 'departed') ?? all[0]!;
  const words = plainWords(query);
  const found = words ? all.filter((one) => plainWords(`${nameOf(one)} ${one.ship}`).includes(words)) : all;
  // Those of this morning only matter to people who look for them, and the table has them all.
  const ahead = words ? found : all.filter(({ status }) => status !== 'departed');

  const open = (id: string): void => {
    if (id === openId) return;
    setTrail({ ids: [...trail.ids.slice(0, trail.index + 1), id], index: trail.index + 1 });
    setOpenId(id);
  };
  const step = (by: -1 | 1): (() => void) | undefined => {
    const id = trail.ids[trail.index + by];
    if (id === undefined) return undefined;
    return () => {
      setTrail({ ...trail, index: trail.index + by });
      setOpenId(id);
    };
  };
  // On a phone they lie over the page. Closed first: a drawer that waits there only opens for a change.
  const showDetails = (): void => {
    flushSync(() => setInspectorOpen(false));
    setInspectorOpen(true);
  };
  // Also from a message that is older than the last change.
  const replace = (next: Crossing): void =>
    setAll((before) => before.map((one) => (one.id === next.id ? { ...next } : one)));
  const askToCancel = (one: Crossing): void => {
    setDoubted(one);
    setCancelling(true);
  };
  const cancel = (one: Crossing): void => {
    replace({ ...one, status: 'cancelled', delay: 0 });
    toast(`${nameOf(one)} is cancelled`, {
      description: `${one.passengers} passengers get a message in a minute.`,
      action: { label: 'Undo', onClick: () => replace(one) },
    });
  };
  /** The same as in the bars and the page, for people who know that it is there. */
  const menuOf = (one: Crossing): React.ReactElement => (
    <>
      <MenuItem
        icon={<List />}
        onClick={() => {
          open(one.id);
          showDetails();
        }}
      >
        Show details
      </MenuItem>
      <MenuItem
        icon={<ListTree />}
        onClick={() => {
          open(one.id);
          setView('log');
        }}
      >
        Read the log
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={<CalendarX2 />} tone="danger" disabled={isFinal(one)} onClick={() => askToCancel(one)}>
        Cancel crossing…
      </MenuItem>
    </>
  );

  return (
    <AppShell
      product={{ name: 'Veldhaven Ferries', icon: <Waves /> }}
      title={nameOf(crossing)}
      subtitle={describe(crossing)}
      breadcrumbs={[
        { label: 'Timetable', href: '#timetable', onClick: (event) => event.preventDefault() },
        { label: today, href: '#today', onClick: (event) => event.preventDefault() },
        { label: nameOf(crossing) },
      ]}
      history={{ onBack: step(-1), onForward: step(1) }}
      search={
        <TextField
          type="search"
          aria-label="Search crossings"
          placeholder="Search crossings"
          value={query}
          onValueChange={setQuery}
        />
      }
      account={<AccountMenu app="departures" onCommands={() => setSearching(true)} />}
      actions={
        <>
          <ToolbarButton icon={<Printer />} shortcut="⌘P" onClick={() => window.print()}>
            Print
          </ToolbarButton>
          <ToolbarButton
            icon={<CalendarX2 />}
            tone="danger"
            disabled={isFinal(crossing)}
            onClick={() => askToCancel(crossing)}
          >
            Cancel crossing
          </ToolbarButton>
          <ToolbarSeparator />
          <ToolbarButton icon={<Plus />} primary onClick={() => setAdding(true)}>
            Add crossing
          </ToolbarButton>
        </>
      }
      views={
        <Toolbar label="Views">
          <ToolbarGroup label="Show">
            <ToolbarButton pressed={view === 'plan'} onClick={() => setView('plan')}>
              Plan
            </ToolbarButton>
            <ToolbarButton pressed={view === 'log'} onClick={() => setView('log')}>
              Log
            </ToolbarButton>
          </ToolbarGroup>
        </Toolbar>
      }
      viewActions={
        view === 'log' ? (
          <>
            <ToolbarButton icon={<ArrowDownUp />} pressed={newestFirst} onClick={() => setNewestFirst(!newestFirst)}>
              Newest first
            </ToolbarButton>
            <ToolbarButton icon={<Megaphone />} pressed={onlyMessages} onClick={() => setOnlyMessages(!onlyMessages)}>
              Only messages
            </ToolbarButton>
          </>
        ) : undefined
      }
      sidebar={
        <Sidebar label="Crossings">
          <SidebarSection title={words ? `Found ${found.length}` : 'Today'}>
            {ahead.map((one) => (
              <SidebarItem
                key={one.id}
                icon={one.status === 'cancelled' ? <TriangleAlert /> : <Ship />}
                selected={one.id === crossing.id}
                badge={one.status === 'delayed' ? `+${one.delay}` : undefined}
                tone={sidebarTones[one.status]}
                struck={one.status === 'cancelled' ? statuses.cancelled.text : undefined}
                menu={menuOf(one)}
                onClick={() => open(one.id)}
              >
                {nameOf(one)}
              </SidebarItem>
            ))}
          </SidebarSection>
          <SidebarSection title="Harbours" collapsible>
            {ports.map((port) => (
              <SidebarItem key={port} icon={<Anchor />} disabled={port === 'Kråkvik'} onClick={() => setQuery(port)}>
                {port}
              </SidebarItem>
            ))}
          </SidebarSection>
        </Sidebar>
      }
      sidebarOpen={sidebar === 'open'}
      onSidebarOpenChange={(isOpen) => setSidebar(isOpen ? 'open' : 'closed')}
      inspector={<CrossingDetails crossing={crossing} />}
      inspectorTitle="Crossing details"
      inspectorOpen={inspectorOpen}
      onInspectorOpenChange={setInspectorOpen}
      content="page"
      windowState={settings.window}
    >
      {view === 'log' ? (
        <Log crossing={crossing} newestFirst={newestFirst} onlyMessages={onlyMessages} />
      ) : (
        <Stack gap="xl">
          {stormSeen ? null : (
            <Banner tone="warning" title="The northern terminal is closed" onDismiss={() => setStormSeen(true)}>
              Storm near Kråkvik. Crossings to the north do not sail before tomorrow morning.
            </Banner>
          )}
          <Card
            title="Crossings today"
            padding="none"
            actions={
              <Badge appearance="count" label={found.length === 1 ? '1 crossing' : `${found.length} crossings`}>
                {found.length}
              </Badge>
            }
          >
            <Table
              label="Crossings today"
              columns={columns}
              rows={found}
              getRowId={idOf}
              defaultSort={{ column: 'time', direction: 'ascending' }}
              onRowPress={({ id }) => {
                open(id);
                if (narrow) showDetails();
              }}
              rowMenu={menuOf}
              selected={crossing.id}
              rowStatus={rowStatus}
              empty={
                <EmptyState
                  kind="no-results"
                  size="sm"
                  title={`No crossing with “${query.trim()}”`}
                  actions={<Button onClick={() => setQuery('')}>Clear the search</Button>}
                />
              }
            />
          </Card>
          <CrossingForm key={JSON.stringify(crossing)} crossing={crossing} onSave={replace} />
        </Stack>
      )}
      <AddCrossing
        open={adding}
        onOpenChange={setAdding}
        onAdd={(added) => {
          setAll([...all, added].toSorted((a, b) => a.time.localeCompare(b.time)));
          open(added.id);
        }}
      />
      <ConfirmDialog
        open={cancelling}
        onOpenChange={setCancelling}
        tone="danger"
        icon={<CalendarX2 />}
        title={doubted && `Cancel the ${doubted.time} to ${doubted.to}?`}
        description={doubted && `All ${doubted.passengers} passengers get a message and their money back.`}
        confirmText="Cancel crossing"
        cancelText="Keep it"
        onConfirm={() => doubted && cancel(doubted)}
      />
      <Palette
        app="departures"
        open={searching}
        onOpenChange={setSearching}
        commands={[
          {
            label: 'This crossing',
            options: [
              {
                id: 'cancel',
                label: `Cancel the ${nameOf(crossing)}`,
                icon: <CalendarX2 />,
                disabled: isFinal(crossing),
                onSelect: () => askToCancel(crossing),
              },
              {
                id: 'view',
                label: view === 'log' ? 'Show the plan' : 'Read the log',
                icon: <ListTree />,
                onSelect: () => setView(view === 'log' ? 'plan' : 'log'),
              },
              { id: 'details', label: 'Show details', icon: <List />, onSelect: showDetails },
              { id: 'print', label: 'Print', icon: <Printer />, keys: 'Mod+P', onSelect: () => window.print() },
            ],
          },
          {
            label: 'Crossings',
            options: [
              { id: 'add', label: 'Add crossing', icon: <Plus />, onSelect: () => setAdding(true) },
              ...all.map((one) => ({
                id: `open-${one.id}`,
                label: `Open ${nameOf(one)}`,
                description: describe(one),
                keywords: [one.ship],
                icon: <Ship />,
                onSelect: () => open(one.id),
              })),
            ],
          },
        ]}
      />
    </AppShell>
  );
}
