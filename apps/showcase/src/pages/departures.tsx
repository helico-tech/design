import {
  AppShell,
  Button,
  ConfirmDialog,
  Dialog,
  DialogClose,
  Field,
  FormSection,
  Select,
  Sidebar,
  SidebarItem,
  type SidebarItemProps,
  SidebarSection,
  Stack,
  Text,
  TextField,
  type TextProps,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSeparator,
} from '@helico-tech/ui';
import {
  Anchor,
  ArrowDownUp,
  CalendarX2,
  CircleCheck,
  Clock,
  Megaphone,
  Plus,
  Printer,
  Ship,
  TicketCheck,
  TriangleAlert,
  Waves,
} from 'lucide-react';
import * as React from 'react';
import {
  crew,
  type Crossing,
  type CrossingStatus,
  crossings as initialCrossings,
  logs,
  ports,
  ships,
  today,
} from '../data/ferries';
import { useQueryState, useShowcase } from '../settings';

const options = (names: readonly string[]): { value: string; label: string }[] =>
  names.map((name) => ({ value: name, label: name }));

const statuses: Record<CrossingStatus, { icon: React.ReactNode; tone: TextProps['tone']; text: string }> = {
  boarding: { icon: <TicketCheck />, tone: 'accent', text: 'Boarding' },
  cancelled: { icon: <CalendarX2 />, tone: 'danger', text: 'Cancelled' },
  delayed: { icon: <Clock />, tone: 'warning', text: 'Delayed' },
  onTime: { icon: <CircleCheck />, tone: 'success', text: 'On time' },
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

function Fact({ name, children }: { name: string; children: React.ReactNode }): React.ReactElement {
  return (
    <Stack direction="row" justify="between" align="baseline" gap="md">
      <Text variant="label" tone="secondary">
        {name}
      </Text>
      <Text render={<span />}>{children}</Text>
    </Stack>
  );
}

function Load({ crossing }: { crossing: Crossing }): React.ReactElement {
  const ship = ships.find(({ name }) => name === crossing.ship);
  const status = statuses[crossing.status];
  return (
    <Stack gap="xl">
      <Stack gap="xs">
        <Text variant="heading">Status</Text>
        <Text tone={status.tone}>
          {status.icon} {status.text}
        </Text>
        {crossing.notice ? <Text tone="secondary">{crossing.notice}</Text> : null}
      </Stack>
      <Stack gap="xs">
        <Text variant="heading">Load</Text>
        <Fact name="Passengers">
          {crossing.passengers} of {ship?.passengers}
        </Fact>
        <Fact name="Cars">{ship?.cars ? `${crossing.cars} of ${ship.cars}` : 'No car deck'}</Fact>
      </Stack>
      <Stack gap="xs">
        <Text variant="heading">On the bridge</Text>
        <Fact name="Captain">{crossing.captain}</Fact>
        <Fact name="Wind">Force 5, south-west</Fact>
      </Stack>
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
  const cancelled = crossing.status === 'cancelled';
  const badDelay = !/^\d{1,3}$/.test(String(draft.delay));
  return (
    <Stack gap="xl">
      <FormSection
        title="Crossing"
        description={cancelled ? 'Cancelled crossings cannot be changed.' : 'Changes are shown at the berth at once.'}
      >
        <Field label="Ship" disabled={cancelled}>
          <Select
            items={options(ships.map(({ name }) => name))}
            value={draft.ship}
            onValueChange={(ship) => change({ ship })}
          />
        </Field>
        <Field label="Captain" disabled={cancelled}>
          <Select items={options(crew)} value={draft.captain} onValueChange={(captain) => change({ captain })} />
        </Field>
        <Field label="Berth" disabled={cancelled}>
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
          disabled={cancelled}
          error={badDelay ? 'Enter a whole number of minutes, from 0 to 999.' : undefined}
        >
          <TextField
            inputMode="numeric"
            value={Number.isNaN(draft.delay) ? '' : String(draft.delay)}
            onValueChange={(text) => change({ delay: Number.parseInt(text, 10) })}
            suffix="min"
          />
        </Field>
        <Field label="Notice" description="Shown on the board and in the app." disabled={cancelled}>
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
      {entries.length === 0 ? <Text tone="secondary">Nothing has happened yet.</Text> : null}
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
      id: `${time.replace(':', '')}-${to.toLowerCase().replaceAll(' ', '-')}`,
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
  const [crossings, setCrossings] = React.useState(initialCrossings);
  const [openId, setOpenId] = useQueryState('crossing', '1740-sundholm');
  const [query, setQuery] = useQueryState('q', '');
  const [sidebar, setSidebar] = useQueryState('sidebar', 'open');
  const [view, setView] = useQueryState('view', 'plan');
  const [newestFirst, setNewestFirst] = React.useState(false);
  const [onlyMessages, setOnlyMessages] = React.useState(false);
  const [inspectorOpen, setInspectorOpen] = React.useState(true);
  const [adding, setAdding] = React.useState(false);
  const [cancelling, setCancelling] = React.useState(false);
  // The crossings that were open, for back and forward.
  const [trail, setTrail] = React.useState({ ids: [openId], index: 0 });

  const crossing = crossings.find(({ id }) => id === openId) ?? crossings[0]!;
  const found = crossings.filter((one) => `${nameOf(one)} ${one.ship}`.toLowerCase().includes(query.toLowerCase()));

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
  const replace = (next: Crossing): void =>
    setCrossings(crossings.map((one) => (one.id === next.id ? { ...next } : one)));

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
      account={
        <Button variant="ghost" onClick={() => setInspectorOpen(true)}>
          Ines Achterberg
        </Button>
      }
      actions={
        <>
          <ToolbarButton icon={<Printer />} shortcut="⌘P" onClick={() => window.print()}>
            Print
          </ToolbarButton>
          <ToolbarButton
            icon={<CalendarX2 />}
            tone="danger"
            disabled={crossing.status === 'cancelled'}
            onClick={() => setCancelling(true)}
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
          <SidebarSection title={query ? `Found ${found.length}` : 'Today'}>
            {found.map((one) => (
              <SidebarItem
                key={one.id}
                icon={one.status === 'cancelled' ? <TriangleAlert /> : <Ship />}
                selected={one.id === crossing.id}
                badge={one.status === 'delayed' ? `+${one.delay}` : undefined}
                tone={sidebarTones[one.status]}
                struck={one.status === 'cancelled' ? statuses.cancelled.text : undefined}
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
      inspector={<Load crossing={crossing} />}
      inspectorTitle="Crossing details"
      inspectorOpen={inspectorOpen}
      onInspectorOpenChange={setInspectorOpen}
      content="page"
      windowState={settings.window}
    >
      {view === 'log' ? (
        <Log crossing={crossing} newestFirst={newestFirst} onlyMessages={onlyMessages} />
      ) : (
        <CrossingForm key={JSON.stringify(crossing)} crossing={crossing} onSave={replace} />
      )}
      <AddCrossing
        open={adding}
        onOpenChange={setAdding}
        onAdd={(added) => {
          setCrossings([...crossings, added].toSorted((a, b) => a.time.localeCompare(b.time)));
          open(added.id);
        }}
      />
      <ConfirmDialog
        open={cancelling}
        onOpenChange={setCancelling}
        tone="danger"
        icon={<CalendarX2 />}
        title={`Cancel the ${crossing.time} to ${crossing.to}?`}
        description={`All ${crossing.passengers} passengers get a message and their money back. You cannot undo this.`}
        confirmText="Cancel crossing"
        cancelText="Keep it"
        onConfirm={() => replace({ ...crossing, status: 'cancelled', delay: 0 })}
      />
    </AppShell>
  );
}
