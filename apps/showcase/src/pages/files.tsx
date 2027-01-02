import {
  AppShell,
  Button,
  Container,
  countIds,
  DescriptionList,
  Dialog,
  DialogClose,
  Dropzone,
  EmptyState,
  Field,
  FileIcon,
  Form,
  FormSection,
  Image,
  type IdSet,
  nothing,
  QuickLook,
  RelativeTime,
  Select,
  Sidebar,
  SidebarItem,
  SidebarSection,
  Stack,
  StatusBar,
  StatusBarItem,
  type TableSort,
  Text,
  TextField,
  Toolbar,
  ToolbarButton,
  VisuallyHidden,
} from '@helico-tech/ui';
import { type DateRange, DateRangePicker } from '@helico-tech/ui/date';
import { CollectionGrid, type CollectionGridItemContent } from '@helico-tech/ui/list';
import { SplitView } from '@helico-tech/ui/split-view';
import { DataTable, type DataTableColumn } from '@helico-tech/ui/table';
import { FileStack, FolderOpen, Images, LayoutGrid, ListFilter, ListTree, Upload, Waves } from 'lucide-react';
import * as React from 'react';
import { type Entry, fileNameKey, folders, photos, readFolder, root, today, topFolders } from '../data/files';
import { kilobytes } from '../data/formats';
import { plainWords } from '../data/plain-words';
import { addressOf, followLink, navigate, useAddress, useQueryState, useShowcase } from '../settings';
import { AccountMenu } from './parts/account';
import { useFileUploads } from './parts/file-uploads';
import { Palette } from './parts/palette';
import { useSearchKey } from './parts/search-key';

const views = [
  { id: 'list', label: 'List', icon: <ListTree /> },
  { id: 'icons', label: 'Icons', icon: <LayoutGrid /> },
  { id: 'gallery', label: 'Gallery', icon: <Images /> },
] as const;
const orders = [
  { value: '', label: 'Folder order' },
  { value: 'name:ascending', label: 'Name, A to Z' },
  { value: 'name:descending', label: 'Name, Z to A' },
  { value: 'changed:descending', label: 'Newest first' },
  { value: 'changed:ascending', label: 'Oldest first' },
  { value: 'size:descending', label: 'Largest first' },
  { value: 'size:ascending', label: 'Smallest first' },
];
const presets = [
  { label: 'March inspections', value: { from: '2027-03-01', to: today } },
  { label: 'February inspections', value: { from: '2027-02-01', to: '2027-02-28' } },
];
const byName = new Intl.Collator('en-GB', { numeric: true, sensitivity: 'base' });
const number = new Intl.NumberFormat('en-GB');
const fileSize = new Intl.NumberFormat('en-GB', kilobytes);
const idOf = ({ id }: Entry): string => id;
const nameOf = ({ name }: Entry): string => name;
const sizeOf = ({ bytes }: Entry): number => bytes ?? 0;
const changedOf = ({ changed }: Entry): string => changed;
const filesNone: readonly Entry[] = [];

function rangeOf(text: string): DateRange | null {
  if (!/^\d{4}-\d{2}-\d{2}\/\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const [from, to] = text.split('/') as [string, string];
  return from <= to &&
    [from, to].every((day) => Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day)
    ? { from, to }
    : null;
}

function FileName({ name }: { name: string }): React.ReactElement {
  const letters = Array.from(name);
  return letters.length <= 36 ? (
    <Text variant="label" render={<bdi />}>
      {name}
    </Text>
  ) : (
    <>
      <Text variant="label" render={<bdi />} aria-hidden="true" title={name}>
        {letters.slice(0, 20).join('')}…{letters.slice(-15).join('')}
      </Text>
      <VisuallyHidden>{name}</VisuallyHidden>
    </>
  );
}

function EntryIcon({ entry, large = false }: { entry: Entry; large?: boolean }): React.ReactElement {
  return (
    <FileIcon name={entry.name} kind={entry.folder ? 'folder' : undefined} size={large ? 'lg' : 'sm'} decorative />
  );
}

function When({ day }: { day: string }): React.ReactElement {
  return <RelativeTime date={day} mode="date" format={{ dateStyle: 'medium' }} timeZone="UTC" />;
}

const columns: readonly DataTableColumn<Entry>[] = [
  {
    id: 'name',
    header: 'Name',
    rowHeader: true,
    sortBy: nameOf,
    minSize: 160,
    cell: (entry) => (
      <Stack direction="row" align="center" gap="xs">
        <EntryIcon entry={entry} />
        <FileName name={entry.name} />
      </Stack>
    ),
  },
  { id: 'changed', header: 'Changed', sortBy: changedOf, size: 125, cell: ({ changed }) => <When day={changed} /> },
  {
    id: 'size',
    header: 'Size',
    sortBy: sizeOf,
    size: 90,
    align: 'end',
    cell: ({ bytes }) => (bytes === undefined ? '—' : fileSize.format(bytes / 1000)),
  },
];
const drawIcon = (entry: Entry): CollectionGridItemContent => ({
  media: <EntryIcon entry={entry} large />,
  title: <FileName name={entry.name} />,
});
const drawGallery = (entry: Entry): CollectionGridItemContent => ({
  media: entry.picture ? (
    <Image src={entry.picture} width={1600} height={900} alt="" />
  ) : (
    <EntryIcon entry={entry} large />
  ),
  title: <FileName name={entry.name} />,
  description: entry.remote ? 'Not downloaded' : <When day={entry.changed} />,
});

const drawPreviewActions = (close: () => void): React.ReactElement => <Button onClick={close}>Back to files</Button>;

function filePreview(entry: Entry): React.ReactElement {
  return (
    <Stack gap="md">
      {entry.picture ? (
        <Image src={entry.picture} width={1600} height={900} alt={entry.name.replace(/\.svg$/, '')} />
      ) : (
        <EntryIcon entry={entry} large />
      )}
      {entry.remote && <Text>This file has not been downloaded.</Text>}
      <DescriptionList
        items={[
          { label: 'Changed', value: <When day={entry.changed} /> },
          { label: 'Size', value: entry.bytes === undefined ? 'Folder' : fileSize.format(entry.bytes / 1000) },
        ]}
      />
    </Stack>
  );
}

export default function FilesPage(): React.ReactElement {
  const { settings } = useShowcase();
  const { path } = useAddress();
  const [folderId] = useQueryState('folder', photos.id);
  const [viewId, setView] = useQueryState('view', 'list');
  const [fileId, setFile] = useQueryState('open', '');
  const [query, setQuery] = useQueryState('q', '');
  const [rangeText, setRange] = useQueryState('range', '');
  const [order, setOrder] = useQueryState('sort', '');
  const view = views.find(({ id }) => id === viewId)?.id ?? 'list';
  const folder = folders.get(folderId);
  const [filtering, setFiltering] = React.useState(false);
  const [commands, setCommands] = React.useState(false);
  const search = React.useRef<HTMLInputElement>(null);
  useSearchKey(search);

  const [uploads, setUploads] = React.useState<Readonly<Record<string, readonly Entry[]>>>({});
  const [names, setNames] = React.useState<Readonly<Record<string, string>>>({});
  const [renaming, setRenaming] = React.useState<Entry | null>(null);
  const [newName, setNewName] = React.useState('');
  const entries = React.useMemo(() => {
    if (!folder || folder.denied) return filesNone;
    const contents = [...readFolder(folder), ...(uploads[folder.id] ?? [])];
    for (const [index, entry] of contents.entries()) {
      const name = names[entry.id];
      if (name !== undefined) contents[index] = { ...entry, name };
    }
    return contents;
  }, [folder, uploads, names]);
  const byId = React.useMemo(() => new Map(entries.map((entry) => [entry.id, entry])), [entries]);
  const active = React.useRef(new Map<string, string>());
  const remember = (id: string): void => {
    active.current.set(folderId, id);
  };
  const [start, setStart] = React.useState<{ folder: string; id: string | undefined }>();
  const switchView = (id: string): void => {
    if (id === view) return;
    setStart({ folder: folderId, id: active.current.get(folderId) });
    setView(id);
  };
  const [choice, setChoice] = React.useState<{ folder: string; value: IdSet }>({ folder: folderId, value: nothing });
  const selection = choice.folder === folderId ? choice.value : nothing;
  const choose = (value: IdSet): void => setChoice({ folder: folderId, value });

  const wanted = plainWords(React.useDeferredValue(query));
  const range = React.useMemo(() => rangeOf(rangeText), [rangeText]);
  const [column, direction] = order.split(':');
  const sortedBy = columns.find(({ id }) => id === column)?.sortBy;
  const sort = React.useMemo<TableSort | null>(
    () =>
      sortedBy && column && (direction === 'ascending' || direction === 'descending') ? { column, direction } : null,
    [sortedBy, column, direction],
  );
  const ordered = React.useMemo(() => {
    if (!sortedBy || !sort) return entries;
    return entries.toSorted((one, two) => {
      if (Boolean(one.folder) !== Boolean(two.folder)) return one.folder ? -1 : 1;
      const a = sortedBy(one);
      const b = sortedBy(two);
      const compared = typeof a === 'number' && typeof b === 'number' ? a - b : byName.compare(String(a), String(b));
      return sort.direction === 'descending' ? -compared : compared;
    });
  }, [entries, sortedBy, sort]);
  const isSearching = wanted !== '';
  const searchWords = React.useMemo(
    () => (isSearching ? ordered.map((entry) => plainWords(entry.name)) : null),
    [ordered, isSearching],
  );
  const shown = React.useMemo(() => {
    if (!wanted && !range) return ordered;
    return ordered.filter((entry, index) => {
      if (range && !entry.folder && (entry.changed < range.from || entry.changed > range.to)) return false;
      return !wanted || (searchWords?.[index]?.includes(wanted) ?? false);
    });
  }, [ordered, range, wanted, searchWords]);
  const shownIds = React.useMemo(() => new Set(shown.map(idOf)), [shown]);
  // Quick Look uses the same item objects as the table and grid, and only walks previewable files.
  const look = React.useMemo(() => shown.filter((entry) => !entry.folder), [shown]);
  const openEntry = byId.get(fileId);
  const openFile = openEntry && !openEntry.folder && shownIds.has(fileId) ? fileId : null;

  const folderAddress = (id: string): string =>
    addressOf(path, { folder: id === photos.id ? null : id, open: null, q: null });
  const goTo = (id: string): void => {
    if (id !== folderId) navigate(folderAddress(id));
  };
  const inspect = (entry: Entry): void => {
    if (entry.folder) goTo(entry.folder.id);
    else navigate(addressOf(path, { open: entry.id }));
  };
  const uploadsUI = useFileUploads(folderId, entries, (id, added) => {
    setUploads((before) => ({ ...before, [id]: [...(before[id] ?? []), ...added] }));
  });
  const canWrite = Boolean(folder && !folder.denied);
  const invalidName = (entry: Entry, name: string): string | undefined => {
    const next = name.trim();
    if (!next || next === '.' || next === '..' || /[/\\]/.test(next)) return 'Enter a file name without slashes.';
    const key = fileNameKey(next);
    if (entries.some((other) => other.id !== entry.id && fileNameKey(other.name) === key))
      return 'A file with this name already exists.';
  };
  const rename = (entry: Entry, name: string): void => setNames((before) => ({ ...before, [entry.id]: name.trim() }));

  const parent = folder?.parent;
  const crumbs = [];
  for (let ancestor = folder; ancestor; ancestor = ancestor.parent) {
    crumbs.unshift(
      ancestor === folder
        ? { label: ancestor.name }
        : { label: ancestor.name, href: folderAddress(ancestor.id), onClick: followLink },
    );
  }
  const clear = (): void => navigate(addressOf(path, { q: null, range: null }), { replace: true });
  const empty =
    !folder || folder.denied ? (
      <EmptyState
        level={2}
        kind={folder ? 'no-access' : 'error'}
        title={folder ? 'You don’t have access to this folder' : 'Folder not found'}
        actions={<Button onClick={() => goTo((parent ?? root).id)}>Back to files</Button>}
      >
        {folder ? 'Only the crewing team can open Crew records.' : 'It may have moved, or the link may be incorrect.'}
      </EmptyState>
    ) : wanted || range ? (
      <EmptyState
        level={2}
        kind="no-results"
        title="No files match"
        actions={<Button onClick={clear}>Clear filters</Button>}
      />
    ) : (
      <EmptyState
        level={2}
        title="This folder is empty"
        actions={<Button onClick={uploadsUI.open}>Upload files</Button>}
      />
    );
  const count = `${number.format(shown.length)} ${shown.length === 1 ? 'entry' : 'entries'}`;
  const selected = countIds(selection, entries.length);
  const closePreview = (): void => setFile('');
  const defaultActiveId = (start?.folder === folderId ? start.id : undefined) ?? openFile ?? undefined;
  const onListKey = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (!event.currentTarget.contains(event.target as Node) || event.defaultPrevented) return;
    if (event.key === 'F2' && view === 'list') {
      const id = active.current.get(folderId);
      const entry = id && byId.get(id);
      if (!entry || entry.folder) return;
      event.preventDefault();
      setNewName(entry.name);
      setRenaming(entry);
    }
  };
  const fileList =
    view === 'list' ? (
      <DataTable
        key={folderId}
        label="Files in this folder"
        columns={columns}
        rows={shown}
        getRowId={idOf}
        fill
        rowHeight="xs"
        empty={empty}
        selectable
        selection={selection}
        onSelectionChange={choose}
        defaultActiveId={defaultActiveId}
        onActiveIdChange={remember}
        onRowPress={inspect}
        onKeyDown={onListKey}
        sort={sort}
        sortRows={false}
        onSortChange={(next) => setOrder(`${next.column}:${next.direction}`)}
      />
    ) : (
      <CollectionGrid
        key={`${folderId}:${view}`}
        label={view === 'icons' ? 'File icons' : 'File gallery'}
        items={shown}
        getKey={idOf}
        getName={nameOf}
        renderItem={view === 'icons' ? drawIcon : drawGallery}
        itemSize={view === 'icons' ? 100 : 180}
        layout={view === 'icons' ? 'icons' : 'tiles'}
        selectionMode="multiple"
        boxes
        selection={selection}
        onSelectionChange={choose}
        defaultActiveId={defaultActiveId}
        onActiveIdChange={remember}
        onOpen={inspect}
        rename={{
          validate: invalidName,
          onCommit: (entry, name) => {
            if (entry.folder) return 'This folder cannot be renamed.';
            rename(entry, name);
          },
          selectRange: (name) => [0, Math.max(0, name.lastIndexOf('.')) || name.length],
        }}
        fill
        empty={empty}
      />
    );

  return (
    <AppShell
      product={{ name: 'Veldhaven Ferries', icon: <Waves /> }}
      title="Files"
      breadcrumbs={crumbs.length ? crumbs : [{ label: 'Files' }]}
      history={{ onBack: () => history.back(), onForward: () => history.forward() }}
      search={
        <TextField
          ref={search}
          type="search"
          aria-label="Search files"
          placeholder="Search files"
          aria-keyshortcuts="/"
          value={query}
          onValueChange={setQuery}
        />
      }
      account={<AccountMenu app="files" onCommands={() => setCommands(true)} />}
      sidebar={
        <Sidebar label="File locations">
          <SidebarSection title="Locations">
            {[root, ...topFolders].map((one) => (
              <SidebarItem
                key={one.id}
                icon={<FolderOpen />}
                selected={folderId === one.id}
                href={folderAddress(one.id)}
                onClick={followLink}
              >
                {one.id === root.id ? 'All folders' : one.name}
              </SidebarItem>
            ))}
          </SidebarSection>
        </Sidebar>
      }
      views={
        <Toolbar label="File views">
          {views.map(({ id, label, icon }) => (
            <ToolbarButton key={id} icon={icon} pressed={view === id} onClick={() => switchView(id)}>
              {label}
            </ToolbarButton>
          ))}
        </Toolbar>
      }
      viewActions={
        <ToolbarButton icon={<ListFilter />} pressed={Boolean(range || sort)} onClick={() => setFiltering(true)}>
          Filters and order
        </ToolbarButton>
      }
      actions={
        <>
          {parent && (
            <ToolbarButton icon={<FileStack />} onClick={() => goTo(parent.id)}>
              Parent folder
            </ToolbarButton>
          )}
          <ToolbarButton primary icon={<Upload />} disabled={!canWrite} onClick={uploadsUI.open}>
            Upload
          </ToolbarButton>
        </>
      }
      content="flush"
      windowState={settings.window}
    >
      <SplitView
        panes={[
          {
            id: 'files',
            label: folder?.name ?? 'Folder',
            flush: true,
            children: (
              <QuickLook
                items={look}
                getKey={idOf}
                getName={nameOf}
                renderPreview={filePreview}
                current={openFile}
                open={openFile !== null}
                onCurrentChange={(id) => {
                  if (id === null) return;
                  if (openFile === null) navigate(addressOf(path, { open: id }));
                  else setFile(id);
                }}
                onOpenChange={(open) => {
                  if (!open) setFile('');
                }}
                actions={drawPreviewActions.bind(null, closePreview)}
              >
                {fileList}
              </QuickLook>
            ),
            footer: (
              <StatusBar
                start={
                  <StatusBarItem>
                    <output>{count}</output>
                  </StatusBarItem>
                }
                end={selected > 0 ? <StatusBarItem>{number.format(selected)} selected</StatusBarItem> : null}
              />
            ),
          },
        ]}
      />
      <Dropzone scope="page" multiple disabled={!canWrite} onFiles={uploadsUI.add} />
      {uploadsUI.panel}
      <Dialog
        title="Filters and order"
        open={filtering}
        onOpenChange={setFiltering}
        footer={<DialogClose>Done</DialogClose>}
      >
        <FormSection title="Show files">
          <Field label="Changed between">
            <DateRangePicker
              now={today}
              value={range}
              presets={presets}
              onValueChange={(next) => setRange(next ? `${next.from}/${next.to}` : '')}
            />
          </Field>
          <Field label="Order">
            <Select items={orders} value={sort ? order : ''} onValueChange={setOrder} />
          </Field>
          {(query || range) && <Button onClick={clear}>Clear filters</Button>}
        </FormSection>
      </Dialog>
      <Dialog
        title="Rename file"
        open={renaming !== null}
        onOpenChange={(open) => {
          if (!open) setRenaming(null);
        }}
      >
        {renaming && (
          <Container padding="none">
            <Form
              onFormSubmit={() => {
                rename(renaming, newName);
                setRenaming(null);
              }}
            >
              <FormSection title="New name">
                <Field name="name" label="File name" required validate={() => invalidName(renaming, newName)}>
                  <TextField
                    value={newName}
                    onValueChange={setNewName}
                    onFocus={(event) => {
                      const end = event.currentTarget.value.lastIndexOf('.');
                      event.currentTarget.setSelectionRange(0, end > 0 ? end : event.currentTarget.value.length);
                    }}
                  />
                </Field>
                <Stack direction="row" gap="sm" wrap>
                  <DialogClose>Cancel</DialogClose>
                  <Button type="submit" variant="primary">
                    Save name
                  </Button>
                </Stack>
              </FormSection>
            </Form>
          </Container>
        )}
      </Dialog>
      <Palette
        app="files"
        open={commands}
        onOpenChange={setCommands}
        commands={[
          {
            label: 'Files',
            options: [
              { id: 'upload', label: 'Upload files', icon: <Upload />, disabled: !canWrite, onSelect: uploadsUI.open },
              { id: 'filter', label: 'Filters and order', icon: <ListFilter />, onSelect: () => setFiltering(true) },
              ...views.map(({ id, label, icon }) => ({
                id,
                label: `${label} view`,
                icon,
                onSelect: () => switchView(id),
              })),
            ],
          },
        ]}
      />
    </AppShell>
  );
}
