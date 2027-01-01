import {
  AppShell,
  BulkActionBar,
  Button,
  ConfirmDialog,
  DisplayOptions,
  EmptyState,
  everything,
  type Filter,
  FilterBar,
  type FilterField,
  filtersToText,
  forNewQuestion,
  hasId,
  type IdSet,
  MenuItem,
  MenuSeparator,
  nothing,
  passesFilters,
  SavedViews,
  SidePanel,
  Stack,
  StatusBar,
  StatusBarItem,
  type StatusProps,
  TextField,
  textToFilters,
  toast,
  ToolbarButton,
  withIds,
} from '@helico-tech/ui';
import { SplitView } from '@helico-tech/ui/split-view';
import { ColumnPicker, type ColumnState, DataTable, type DataTableColumn } from '@helico-tech/ui/table';
import {
  Ban,
  Building2,
  CircleCheck,
  Download,
  FilterX,
  ListFilter,
  MapPin,
  MessageCircleQuestionMark,
  PanelRight,
  RefreshCw,
  Search,
  Trash2,
  Undo2,
  UsersRound,
  WalletCards,
  Waves,
} from 'lucide-react';
import * as React from 'react';
import { type Customer, makeCustomers, perEuro } from '../data/customers';
import { type CustomerView, fixedViews, statusNames, type ViewContent } from '../data/customer-views';
import { crew } from '../data/ferries';
import { useKept } from '../data/kept';
import { pause } from '../data/pause';
import { plainWords } from '../data/plain-words';
import { addressOf, navigate, useAddress, useQueryState, useShowcase } from '../settings';
import { AccountMenu } from './parts/account';
import { columnsToText, textToColumns } from './parts/columns-text';
import { customerColumns } from './parts/customer-columns';
import { CustomerDetails, Day } from './parts/customer-details';
import { downloadTable } from './parts/download';
import { Palette } from './parts/palette';
import { useSearchKey } from './parts/search-key';
import { useChanges } from './parts/use-changes';

/* ---- What the table shows ---- */

const currencyNames = new Intl.DisplayNames('en-GB', { type: 'currency' });
const collator = new Intl.Collator('en-GB');

const better: Readonly<Record<string, Partial<DataTableColumn<Customer>>>> = {
  // In euros, or a customer with 8,000 krónur would stand above one with 700 dinar.
  balance: { sortBy: ({ balance, currency }) => balance / perEuro[currency] },
  turnover: { sortBy: ({ turnover, currency }) => turnover / perEuro[currency] },
  limit: { sortBy: ({ limit, currency }) => limit / perEuro[currency] },
  // On a phone an amount without its currency says nothing.
  currency: { hideInBlocks: false },
  city: { hideInBlocks: true },
  since: { cell: ({ since }) => <Day date={since} /> },
  lastCrossing: { cell: ({ lastCrossing }) => <Day date={lastCrossing} /> },
  manager: { cell: ({ manager }) => <bdi>{manager}</bdi> },
  contact: {
    edit: {
      value: ({ contact }) => contact,
      check: (value) => (value.trim() === '' ? 'Write the name of a person.' : undefined),
    },
  },
};
const columns = customerColumns.map((column) => Object.assign({}, column, better[column.id]));
const columnIds = columns.map(({ id }) => id);
const idOf = ({ id }: Customer): string => id;

const rowStatus = ({ status }: Customer): StatusProps | undefined => {
  if (status === 'blocked') return { tone: 'danger' };
  return status === 'late' ? { tone: 'warning' } : undefined;
};

type Status = Customer['status'];
const statuses = Object.keys(statusNames) as Status[];
const groupings = [
  { value: 'status', label: 'Status' },
  { value: 'currency', label: 'Currency' },
  { value: 'country', label: 'Country' },
  { value: 'plan', label: 'Plan' },
  { value: 'manager', label: 'Manager' },
] as const;
type Grouping = (typeof groupings)[number]['value'];
const groupName = (by: Grouping, group: string): string => {
  if (by === 'status') return statusNames[group as Status];
  return by === 'currency' ? `${currencyNames.of(group) ?? group} (${group})` : group;
};
const orders = ['name', 'balance', 'open', 'lastCrossing', 'crossings', 'turnover', 'score', 'since', 'id'].flatMap(
  (id) => columns.filter((column) => column.id === id).map(({ header }) => ({ value: id, label: header })),
);

const customers = (): readonly Customer[] => makeCustomers(5000);
const same = (value: string): { value: string; label: string } => ({ value, label: value });
const fieldsFor = (all: readonly Customer[]): readonly FilterField[] => {
  const valuesOf = (key: 'city' | 'country' | 'currency' | 'plan' | 'terminal'): string[] =>
    [...new Set(all.map((one) => one[key]))].toSorted(collator.compare);
  return [
    {
      id: 'status',
      label: 'Status',
      icon: <CircleCheck />,
      kind: 'choice',
      items: statuses.map((value) => ({ value, label: statusNames[value] })),
      tests: ['is', 'isNot'],
    },
    {
      id: 'open',
      label: 'Open cases',
      icon: <MessageCircleQuestionMark />,
      kind: 'number',
      tests: ['more', 'less', 'is'],
    },
    {
      id: 'currency',
      label: 'Currency',
      icon: <WalletCards />,
      kind: 'choice',
      items: valuesOf('currency').map((value) => ({ value, label: value, description: currencyNames.of(value) })),
      tests: ['is', 'isNot'],
    },
    {
      id: 'country',
      label: 'Country',
      icon: <MapPin />,
      kind: 'choice',
      items: valuesOf('country').map(same),
      tests: ['is', 'isNot'],
    },
    {
      id: 'city',
      label: 'City',
      icon: <Building2 />,
      kind: 'choice',
      items: valuesOf('city').map(same),
      tests: ['is', 'isNot'],
    },
    { id: 'plan', label: 'Plan', kind: 'choice', items: valuesOf('plan').map(same), tests: ['is', 'isNot'] },
    {
      id: 'manager',
      label: 'Manager',
      icon: <UsersRound />,
      kind: 'choice',
      items: crew.map(same),
      tests: ['is', 'isNot'],
    },
    { id: 'crossings', label: 'Crossings', kind: 'number', tests: ['more', 'less'] },
    { id: 'score', label: 'Score', kind: 'number', tests: ['more', 'less', 'empty', 'notEmpty'] },
  ];
};

/* ---- What people do with customers ---- */

/** What can be different from the data. */
interface Change extends Pick<Customer, 'contact' | 'status'> {
  deleted: boolean;
}
type Task = 'block' | 'delete';

const plural = (count: number): string => `${count.toLocaleString('en-GB')} ${count === 1 ? 'customer' : 'customers'}`;

interface Asked {
  task: Task;
  /** Those that change. */
  about: readonly Customer[];
  /** How many more people chose, that are blocked already. */
  already: number;
  /** How many of them people do not see now. */
  hidden: number;
  /** How many the company has. */
  total: number;
}
const allNames = new Intl.ListFormat('en-GB');

function wordsFor({ task, about, already, hidden, total }: Asked): { title: string; text: string; isAll: boolean } {
  const verb = task === 'delete' ? 'Delete' : 'Block';
  const count = about.length;
  const chosen = count + already;
  const isAll = chosen > 1 && chosen === total;
  const parts: string[] = [];
  if (isAll) parts.push('This is every customer of the company.');
  else if (count > 1 && count <= 4) parts.push(`${allNames.format(about.map(({ name }) => name))}.`);
  else if (count > 4) parts.push(`The other ${plural(total - chosen)} stay as they are.`);
  if (hidden > 0) parts.push(`${plural(hidden)} of these ${hidden === 1 ? 'is' : 'are'} not in this view.`);
  if (already > 0) parts.push(`${plural(already)} ${already === 1 ? 'is' : 'are'} blocked already.`);
  parts.push(
    task === 'delete'
      ? 'Bookings and payments go with it. You can undo this until you close the page.'
      : 'Nobody can book for them any more. Crossings that are booked already still leave.',
  );
  let title = `${verb} ${plural(count)}?`;
  if (count === 1) title = `${verb} ${about[0]!.name}?`;
  if (isAll) title = `${verb} all ${plural(total)}?`;
  return { title, text: parts.join(' '), isAll };
}

/** Three different questions: about one by its name, about some by how many, and about all of them only after typing it. */
function Question({
  asked,
  onClose,
  onConfirm,
}: {
  asked: Asked | undefined;
  onClose: () => void;
  onConfirm: (asked: Asked) => void;
}): React.ReactElement {
  // It keeps its words while it moves away.
  const [last, setLast] = React.useState(asked);
  if (asked && asked !== last) setLast(asked);
  const { title, text, isAll } = last ? wordsFor(last) : { title: '', text: '', isAll: false };
  return (
    <ConfirmDialog
      open={asked !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      tone="danger"
      title={title}
      description={text}
      confirmText={last?.task === 'delete' ? 'Delete' : 'Block'}
      {...(isAll && last ? { requireTyping: String(last.total) } : {})}
      onConfirm={() => {
        if (asked) onConfirm(asked);
      }}
    />
  );
}

/* ---- The page ---- */

const isBlocked = ({ status }: Customer): boolean => status === 'blocked';
const nameOf = (some: readonly Customer[]): string => (some.length === 1 ? some[0]!.name : plural(some.length));
const isOne = (some: readonly Customer[]): string => (some.length === 1 ? 'is' : 'are');
/** Of a view that only this person has, all of it is in the address: then the link works for others too. */
const textOf = (content: Partial<ViewContent>, from: CustomerView): Record<string, string | null> =>
  Object.fromEntries(
    Object.entries(content).map(([key, value]) => [
      key,
      fixedViews.includes(from) && value === from[key as keyof ViewContent] ? null : value,
    ]),
  );

const all = fixedViews[0];
const contentKeys = ['filter', 'sort', 'group', 'columns'] as const satisfies readonly (keyof ViewContent)[];
const words = ({ name, contact, city, id, invoice }: Customer): string =>
  plainWords(`${name} ${contact} ${city} ${id} ${invoice}`);

export default function BackOffice(): React.ReactElement {
  const { settings } = useShowcase();
  const { path, search: address } = useAddress();
  const [query] = useQueryState('q', '');
  const [customerId, setCustomerId] = useQueryState('customer', '');
  // What the server does: `slow`, `failed` and `empty`. In the address, so that each case has a link.
  const [state, setState] = useQueryState('state', '');
  const [given] = React.useState(customers);
  const [fields] = React.useState(() => fieldsFor(given));

  /* ---- Views, and what is in the address ---- */

  const [ownViews, setOwnViews] = useKept<readonly CustomerView[]>('customer-views', []);
  const [viewOrder, setViewOrder] = useKept<readonly string[]>('customer-view-order', []);
  const place = ({ id }: CustomerView): number => (viewOrder.includes(id) ? viewOrder.indexOf(id) : viewOrder.length);
  const views = [...fixedViews, ...ownViews].toSorted((a, b) => place(a) - place(b));
  const params = new URLSearchParams(address);
  const viewId = params.get('view') ?? all.id;
  const view = views.find(({ id }) => id === viewId);
  const base = view ?? all;
  const now = Object.fromEntries(contentKeys.map((key) => [key, params.get(key) ?? base[key]])) as Record<
    keyof ViewContent,
    string
  >;
  const isChanged = view !== undefined && contentKeys.some((key) => now[key] !== view[key]);

  const [selection, setSelection] = React.useState<IdSet>(nothing);
  const ask = (change: Record<string, string | null>, replace = true): void => {
    // What people chose one by one stays, also when the filter hides it. "All" ends, because it would mean others now.
    setSelection(forNewQuestion(selection));
    navigate(addressOf(path, change), { replace });
  };
  const show = (content: Partial<ViewContent>): void =>
    navigate(addressOf(path, textOf(content, base)), { replace: true });
  const openView = (next: CustomerView): void => {
    const { filter, sort, group, columns: shown } = next;
    const isDefault = next.id === all.id;
    ask({ ...textOf({ filter, sort, group, columns: shown }, next), view: isDefault ? null : next.id, q: null }, false);
  };
  const saveNew = (label: string): void => {
    const next: CustomerView = { ...now, id: crypto.randomUUID().slice(0, 8), label };
    setOwnViews((before) => [...before, next]);
    openView(next);
  };

  const filters = React.useMemo(
    // An old link can have a filter that is not there any more.
    () => textToFilters(now.filter).filter(({ field }) => fields.some(({ id }) => id === field)),
    [now.filter, fields],
  );
  const setFilters = (next: readonly Filter[]): void => ask(textOf({ filter: filtersToText(next) }, base));
  const group = groupings.find(({ value }) => value === now.group)?.value;
  const sort = {
    column: now.sort.replace('-', ''),
    direction: now.sort.startsWith('-') ? ('descending' as const) : ('ascending' as const),
  };
  const setSort = ({ column, direction }: typeof sort | { column: string; direction: string }): void =>
    show({ sort: direction === 'descending' ? `-${column}` : column });

  // A drag gives another size many times a second, and a browser refuses an address that changes so often.
  const [dragged, setDragged] = React.useState<ColumnState>();
  const inAddress = React.useMemo(() => textToColumns(now.columns, columnIds), [now.columns]);
  const columnState = dragged ?? inAddress;
  const writeColumns = React.useEffectEvent((next: ColumnState) => {
    show({ columns: columnsToText(next) });
    setDragged(undefined);
  });
  React.useEffect(() => {
    if (!dragged) return;
    const timer = setTimeout(() => writeColumns(dragged), 250);
    return () => clearTimeout(timer);
  }, [dragged]);
  // "Reset" gives nothing, and that is all 24 columns. People mean those of the view.
  const setColumns = (next: ColumnState): void =>
    setDragged(next.order || next.hidden ? { ...columnState, ...next } : textToColumns(base.columns, columnIds));

  /* ---- The rows ---- */

  const { changes, act, undo, last } = useChanges<Change>('customers');
  const rows = React.useMemo(
    () =>
      given.flatMap((one): Customer[] => {
        const change = changes[one.id];
        if (!change) return [one];
        const { deleted, ...others } = change;
        return deleted ? [] : [{ ...one, ...others }];
      }),
    [given, changes],
  );
  const index = React.useMemo(() => new Map(rows.map((one) => [one.id, words(one)])), [rows]);
  const [busy, setBusy] = React.useState(state === 'slow');
  const load = async (): Promise<void> => {
    setBusy(true);
    await pause(700);
    setBusy(false);
    setState('');
  };
  const arrive = React.useEffectEvent(() => {
    setBusy(false);
    setState('');
  });
  React.useEffect(() => {
    if (state !== 'slow') return;
    const timer = setTimeout(() => arrive(), 4000);
    return () => clearTimeout(timer);
  }, [state]);

  const wanted = plainWords(query);
  const isWaiting = busy && state !== '';
  const isThere = !isWaiting && (state === '' || state === 'slow');
  const found = React.useMemo(() => {
    if (!isThere) return [];
    const fits = rows.filter(
      (one) =>
        (wanted === '' || index.get(one.id)?.includes(wanted)) &&
        passesFilters(filters, (field) => one[field as keyof Customer]),
    );
    if (!group) return fits;
    const rank = (one: Customer): string =>
      group === 'status' ? String(statuses.indexOf(one.status)) : groupName(group, one[group]);
    return fits.toSorted((a, b) => collator.compare(rank(a), rank(b)));
  }, [rows, isThere, wanted, index, filters, group]);
  const isMixed = found.some(({ status }) => status !== found[0]!.status);
  const customer = rows.find(({ id }) => id === customerId);

  /* ---- What people chose ---- */

  const chosen = React.useMemo(
    () =>
      selection.mode === 'exclude'
        ? found.filter(({ id }) => hasId(selection, id))
        : rows.filter(({ id }) => selection.ids.has(id)),
    [selection, found, rows],
  );
  const inView = React.useMemo(
    () => (selection.mode === 'exclude' ? chosen.length : found.filter(({ id }) => selection.ids.has(id)).length),
    [selection, chosen, found],
  );
  const elsewhere = chosen.length - inView;
  const [asked, setAsked] = React.useState<Asked>();

  const allow = (some: readonly Customer[]): void => {
    const blocked = some.filter(isBlocked);
    act(`${nameOf(blocked)} can book again`, blocked.map(idOf), { status: 'active' });
    setSelection(nothing);
  };
  const confirm = ({ task, about }: Asked): void => {
    const ids = about.map(idOf);
    if (task === 'delete') {
      if (ids.includes(customerId)) setCustomerId('');
      act(`${nameOf(about)} ${isOne(about)} deleted`, ids, { deleted: true });
    } else act(`${nameOf(about)} ${isOne(about)} blocked`, ids, { status: 'blocked' });
    setSelection(nothing);
  };
  const askAbout = (task: Task, some: readonly Customer[], hidden = 0): void => {
    const about = task === 'block' ? some.filter((one) => !isBlocked(one)) : some;
    if (about.length === 0) return;
    setAsked({ task, about, already: some.length - about.length, hidden, total: rows.length });
  };

  const changeContact = async (one: Customer, value: string): Promise<string | undefined> => {
    await pause(500);
    if (isBlocked(one)) {
      const reason = `${one.name} is blocked. Let them book again first.`;
      toast('The contact is not changed', { tone: 'danger', description: reason });
      return reason;
    }
    act(`${one.name}: the contact is ${value.trim()}`, [one.id], { contact: value.trim() });
    return undefined;
  };

  const download = (): void => {
    downloadTable('customers.csv', [
      columns.map(({ header }) => header),
      ...found.map((one) => columnIds.map((id) => one[id as keyof Customer])),
    ]);
    toast(`${plural(found.length)} in customers.csv`, { tone: 'success' });
  };

  /* ---- What people see ---- */

  const searchRef = React.useRef<HTMLInputElement>(null);
  useSearchKey(searchRef);
  const [searching, setSearching] = React.useState(false);
  const clearFilters = (): void => ask({ ...textOf({ filter: '' }, base), q: null });
  const isNarrowed = wanted !== '' || filters.length > 0;
  const lateCount = rows.filter(({ status }) => status === 'late').length;
  const isMoney = ['balance', 'turnover', 'limit'].includes(sort.column) && group !== 'currency';
  let count = `${found.length.toLocaleString('en-GB')} of ${plural(rows.length)}`;
  if (busy) count = 'Loading…';
  else if (state === 'failed') count = 'Not available';
  else if (!isThere) count = 'No customers';
  else if (!isNarrowed) count = plural(rows.length);

  let empty = (
    <EmptyState
      kind="no-results"
      title="No customer fits all of this"
      actions={<Button onClick={clearFilters}>Clear search and filters</Button>}
    >
      Take a filter away, or search for a name, a person, a city, a number or an invoice.
    </EmptyState>
  );
  if (state === 'failed') {
    empty = (
      <EmptyState kind="error" title="The customers do not come" onRetry={() => void load()}>
        The office server does not answer. Nothing is lost, and bookings go on.
      </EmptyState>
    );
  } else if (state === 'empty') {
    empty = (
      <EmptyState icon={<UsersRound />} title="No customers yet">
        Whoever books for a company for the first time stands here a minute later.
      </EmptyState>
    );
  }

  const openCustomer = (one: Customer): void => setCustomerId(one.id);
  const blockable = chosen.filter((one) => !isBlocked(one)).length;

  const drawMenu = (one: Customer): React.ReactNode => (
    <>
      <MenuItem icon={<PanelRight />} onClick={() => openCustomer(one)}>
        Open
      </MenuItem>
      <MenuSeparator />
      {isBlocked(one) ? (
        <MenuItem icon={<CircleCheck />} onClick={() => allow([one])}>
          Let them book again
        </MenuItem>
      ) : (
        <MenuItem icon={<Ban />} onClick={() => askAbout('block', [one])}>
          Block…
        </MenuItem>
      )}
      <MenuItem icon={<Trash2 />} tone="danger" onClick={() => askAbout('delete', [one])}>
        Delete…
      </MenuItem>
    </>
  );

  return (
    <AppShell
      product={{ name: 'Veldhaven Ferries', icon: <Waves /> }}
      title="Customers"
      subtitle={lateCount > 0 && isThere ? `${lateCount.toLocaleString('en-GB')} pay late` : undefined}
      breadcrumbs={[
        { label: 'Company', href: '#company', onClick: (event) => event.preventDefault() },
        { label: 'Customers' },
      ]}
      search={
        <TextField
          ref={searchRef}
          type="search"
          aria-label="Search customers"
          aria-keyshortcuts="/"
          placeholder="Search customers"
          value={query}
          onValueChange={(text) => ask({ q: text || null })}
        />
      }
      account={<AccountMenu app="back-office" onCommands={() => setSearching(true)} />}
      actions={
        <>
          <ToolbarButton icon={<Undo2 />} shortcut="Mod+Z" disabled={last === undefined} onClick={undo}>
            Undo
          </ToolbarButton>
          <ToolbarButton icon={<RefreshCw />} loading={busy} onClick={() => void load()}>
            Refresh
          </ToolbarButton>
          <ToolbarButton icon={<Download />} disabled={found.length === 0} onClick={download}>
            Download list
          </ToolbarButton>
        </>
      }
      content="flush"
      windowState={settings.window}
    >
      <SplitView
        storageKey="veldhaven:back-office"
        shown={customerId === '' ? 'list' : 'customer'}
        onShownChange={() => setCustomerId('')}
        panes={[
          {
            id: 'list',
            label: 'Customers',
            min: 320,
            flush: true,
            header: (
              <Stack direction="row" gap="sm" align="center" wrap>
                <SavedViews
                  label="Views of the customers"
                  views={views.map(({ id, label }) => ({ id, label, fixed: !ownViews.some((one) => one.id === id) }))}
                  value={view?.id ?? null}
                  changed={isChanged}
                  onValueChange={(id) => openView(views.find((one) => one.id === id) ?? all)}
                  onSaveNew={saveNew}
                  onSave={(id) => {
                    setOwnViews((before) => before.map((one) => (one.id === id ? { ...one, ...now } : one)));
                  }}
                  onReset={() => openView(base)}
                  onRename={(id, label) =>
                    setOwnViews((before) => before.map((one) => (one.id === id ? { ...one, label } : one)))
                  }
                  onDelete={(id) => {
                    setOwnViews((before) => before.filter((one) => one.id !== id));
                    openView(all);
                  }}
                  onShare={() => {
                    void navigator.clipboard.writeText(location.href).then(
                      () => toast('The link to this view is copied'),
                      () => toast('The browser does not let us copy the link', { tone: 'danger' }),
                    );
                  }}
                  onReorder={setViewOrder}
                />
                <FilterBar
                  aria-label="Filters"
                  fields={fields}
                  value={filters}
                  onValueChange={setFilters}
                  end={
                    <Stack direction="row" gap="xs">
                      <ColumnPicker columns={columns} value={columnState} onValueChange={setColumns} />
                      <DisplayOptions
                        groupings={groupings}
                        orders={orders}
                        value={{ group: group ?? null, order: { by: sort.column, direction: sort.direction } }}
                        onValueChange={({ group: by, order }) => {
                          if ((by ?? '') !== now.group) show({ group: by ?? '' });
                          else if (order) setSort({ column: order.by, direction: order.direction });
                        }}
                      />
                    </Stack>
                  }
                />
              </Stack>
            ),
            children: (
              <>
                <DataTable
                  label="Customers"
                  columns={columns}
                  rows={found}
                  getRowId={idOf}
                  sort={sort}
                  onSortChange={setSort}
                  columnState={columnState}
                  onColumnStateChange={setColumns}
                  {...(group
                    ? { groups: { of: (one: Customer) => one[group], label: (one: string) => groupName(group, one) } }
                    : {})}
                  selectable
                  selection={selection}
                  onSelectionChange={setSelection}
                  onRowPress={openCustomer}
                  current={customerId || null}
                  // Where all are late, a mark on each says nothing.
                  {...(isMixed ? { rowStatus } : {})}
                  rowMenu={drawMenu}
                  onCellEdit={(one, _, value) => changeContact(one, value)}
                  rowHeight="sm"
                  loading={busy}
                  empty={empty}
                  fill
                />
                <BulkActionBar
                  selection={selection}
                  total={found.length}
                  elsewhere={elsewhere}
                  onClear={() => setSelection(nothing)}
                  onSelectAll={() =>
                    // Those that the filter hides stay chosen too.
                    setSelection(elsewhere > 0 ? withIds(selection, found.map(idOf), true) : everything)
                  }
                >
                  <ToolbarButton
                    icon={<Ban />}
                    disabled={blockable === 0}
                    onClick={() => askAbout('block', chosen, elsewhere)}
                  >
                    Block…
                  </ToolbarButton>
                  <ToolbarButton
                    icon={<CircleCheck />}
                    disabled={blockable === chosen.length}
                    onClick={() => allow(chosen)}
                  >
                    Let them book again
                  </ToolbarButton>
                  <ToolbarButton icon={<Trash2 />} tone="danger" onClick={() => askAbout('delete', chosen, elsewhere)}>
                    Delete…
                  </ToolbarButton>
                </BulkActionBar>
              </>
            ),
            footer: (
              <StatusBar
                start={
                  <>
                    <StatusBarItem>
                      <output>{count}</output>
                    </StatusBarItem>
                    <StatusBarItem>Every amount is in the currency of the customer</StatusBarItem>
                  </>
                }
                end={isMoney ? <StatusBarItem>In the order of their worth in euros</StatusBarItem> : null}
              />
            ),
          },
          customerId !== '' && {
            id: 'customer',
            label: 'The open customer',
            size: 'lg',
            min: 280,
            flush: true,
            children: (
              <SidePanel
                open
                onClose={() => setCustomerId('')}
                title={customer?.name ?? 'No such customer'}
                description={customer ? `${customer.id}, ${customer.city}` : customerId}
                footer={
                  customer ? (
                    <>
                      <Button onClick={() => askAbout('delete', [customer])}>Delete…</Button>
                      {isBlocked(customer) ? (
                        <Button onClick={() => allow([customer])}>Let them book again</Button>
                      ) : (
                        <Button onClick={() => askAbout('block', [customer])}>Block…</Button>
                      )}
                    </>
                  ) : undefined
                }
              >
                {customer ? (
                  <CustomerDetails customer={customer} />
                ) : (
                  <EmptyState size="sm" title="This customer is not here">
                    Somebody deleted it, or the link is not complete.
                  </EmptyState>
                )}
              </SidePanel>
            ),
          },
        ]}
      />
      <Question asked={asked} onClose={() => setAsked(undefined)} onConfirm={confirm} />
      <Palette
        app="back-office"
        open={searching}
        onOpenChange={setSearching}
        commands={[
          {
            label: 'Customers',
            options: [
              {
                id: 'find',
                label: 'Search customers',
                icon: <Search />,
                keys: '/',
                onSelect: () => searchRef.current?.focus(),
              },
              {
                id: 'undo',
                label: last === undefined ? 'Undo' : `Undo: ${last}`,
                icon: <Undo2 />,
                keys: 'Mod+Z',
                disabled: last === undefined,
                onSelect: undo,
              },
              { id: 'download', label: 'Download list', icon: <Download />, onSelect: download },
              {
                id: 'clear',
                label: 'Clear search and filters',
                icon: <FilterX />,
                disabled: !isNarrowed,
                onSelect: clearFilters,
              },
            ],
          },
          {
            label: 'Views',
            options: views.map((one) => ({
              id: `view-${one.id}`,
              label: one.label,
              icon: <ListFilter />,
              onSelect: () => openView(one),
            })),
          },
        ]}
      />
    </AppShell>
  );
}
