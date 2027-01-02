import {
  AppShell,
  Button,
  countIds,
  Dialog,
  DialogClose,
  Dropzone,
  EmptyState,
  Field,
  Form,
  FormSection,
  type IdSet,
  nothing,
  QuickLook,
  Select,
  Sidebar,
  SidebarItem,
  SidebarSection,
  Stack,
  StatusBar,
  StatusBarItem,
  type TableSort,
  TextField,
  Toolbar,
  ToolbarButton,
} from '@helico-tech/ui';
import { type DateRange, DateRangePicker } from '@helico-tech/ui/date';
import { SplitView } from '@helico-tech/ui/split-view';
import { FileStack, FolderOpen, Images, LayoutGrid, ListFilter, ListTree, Upload, Waves } from 'lucide-react';
import * as React from 'react';
import {
  type Entry,
  fileNameKey,
  type Folder,
  folders,
  photos,
  readFolder,
  root,
  searchableFolders,
  today,
  topFolders,
} from '../data/files';
import { plainWords } from '../data/plain-words';
import { addressOf, navigate, useAddress, useQueryState, useShowcase } from '../settings';
import { AccountMenu } from './parts/account';
import { fileColumns, FileListing, filePreview, idOf, type ListedFile, nameOf } from './parts/file-listing';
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

function rangeOf(text: string): DateRange | null {
  if (!/^\d{4}-\d{2}-\d{2}\/\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const [from, to] = text.split('/') as [string, string];
  return from <= to &&
    [from, to].every((day) => Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day)
    ? { from, to }
    : null;
}

const historyStep = (): number | undefined => (history.state as { step?: number } | null)?.step;
const previewActions = (close: () => void): React.ReactElement => <Button onClick={close}>Back to files</Button>;

/** A new folder or view replaces the old list. Only fill the gap it leaves, never move focus from another control. */
function useFileFocus(folderId: string, view: string) {
  const list = React.useRef<HTMLDivElement>(null);
  const frame = React.useRef(0);
  const destination = React.useRef<string | null>(null);
  const focusWhenLost = React.useCallback((requested = false): void => {
    cancelAnimationFrame(frame.current);
    const until = performance.now() + 700;
    function tryFocus(): void {
      const current = document.activeElement;
      if (current?.closest('[data-ending-style]') && performance.now() < until) {
        frame.current = requestAnimationFrame(tryFocus);
        return;
      }
      if ((!requested && current !== document.body) || !list.current) return;
      const target =
        list.current.querySelector<HTMLElement>('[role="row"][tabindex="0"], [data-slot="empty-state"][tabindex]') ??
        list.current;
      target.focus({ preventScroll: true });
    }
    frame.current = requestAnimationFrame(tryFocus);
  }, []);
  const previous = React.useRef({ folderId, view });
  React.useLayoutEffect(() => {
    const before = previous.current;
    previous.current = { folderId, view };
    if (before.folderId !== folderId || before.view !== view) {
      focusWhenLost(destination.current === folderId);
      destination.current = null;
    }
  }, [folderId, view, focusWhenLost]);
  React.useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const attach = React.useCallback((element: HTMLDivElement | null) => {
    list.current = element;
  }, []);
  const focusInFolder = (id: string): void => {
    destination.current = id;
  };
  return { attach, focusWhenLost, focusInFolder };
}

export default function FilesPage(): React.ReactElement {
  const { settings } = useShowcase();
  const { path, search: addressQuery } = useAddress();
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
  const { attach, focusWhenLost, focusInFolder } = useFileFocus(folderId, view);
  const [pushedPreview, setPushedPreview] = React.useState<{ step: number | undefined; before: string } | null>(null);

  const [uploads, setUploads] = React.useState<Readonly<Record<string, readonly Entry[]>>>({});
  const [names, setNames] = React.useState<Readonly<Record<string, string>>>({});
  const contents = React.useCallback(
    (location: Folder): readonly ListedFile[] => {
      if (location.denied) return [];
      const entries: ListedFile[] = [];
      for (const entry of [...readFolder(location), ...(uploads[location.id] ?? [])]) {
        entries.push({ ...entry, location, name: names[entry.id] ?? entry.name });
      }
      return entries;
    },
    [names, uploads],
  );
  const uploadsUI = useFileUploads(folder, contents, (destination, added) => {
    setUploads((before) => ({ ...before, [destination.id]: [...(before[destination.id] ?? []), ...added] }));
  });

  const [places, setPlaces] = React.useState<Readonly<Record<string, string>>>({});
  const remember = (id: string): void =>
    setPlaces((before) => (before[folderId] === id ? before : { ...before, [folderId]: id }));
  const [choice, setChoice] = React.useState<{ folder: string; value: IdSet }>({ folder: folderId, value: nothing });
  const selection = choice.folder === folderId ? choice.value : nothing;
  const choose = (value: IdSet): void => setChoice({ folder: folderId, value });

  const deferred = React.useDeferredValue(query);
  const wanted = plainWords(deferred);
  const searching = wanted !== '';
  const range = React.useMemo(() => rangeOf(rangeText), [rangeText]);
  const entries = React.useMemo(() => {
    if (!folder || folder.denied) return [];
    if (!searching) return contents(folder);
    return Array.from(searchableFolders(folder)).flatMap((one) =>
      contents(one).filter((entry) => !entry.folder?.denied),
    );
  }, [folder, contents, searching]);
  const [column, direction] = order.split(':');
  const sortedBy = fileColumns.find(({ id }) => id === column)?.sortBy;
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
  const searchWords = React.useMemo(
    () => (searching ? ordered.map(({ name }) => plainWords(name)) : null),
    [ordered, searching],
  );
  const shown = React.useMemo(() => {
    if (!searching && !range) return ordered;
    return ordered.filter((entry, index) => {
      if (range && !entry.folder && (entry.changed < range.from || entry.changed > range.to)) return false;
      return !wanted || (searchWords?.[index]?.includes(wanted) ?? false);
    });
  }, [ordered, range, wanted, searchWords, searching]);
  const byId = React.useMemo(() => new Map(shown.map((entry) => [entry.id, entry])), [shown]);
  // Quick Look and both collections need the same item objects.
  const look = React.useMemo(() => shown.filter((entry) => !entry.folder), [shown]);
  const openEntry = byId.get(fileId);
  const openFile = openEntry && !openEntry.folder ? fileId : null;
  const hasOpen = new URLSearchParams(addressQuery).has('open');
  const discardOpen = React.useEffectEvent(() => setFile(''));
  React.useEffect(() => {
    if (hasOpen && !openFile && query === deferred) discardOpen();
  }, [hasOpen, openFile, query, deferred]);

  const folderAddress = (id: string): string =>
    addressOf(path, { folder: id === photos.id ? null : id, open: null, q: null });
  const goTo = (id: string): void => {
    if (id === folderId) return;
    if (folder?.parent?.id === id) setPlaces((before) => ({ ...before, [id]: folderId }));
    navigate(folderAddress(id));
  };
  const followFolder = (id: string, event: React.MouseEvent): void => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    event.preventDefault();
    goTo(id);
  };
  const openPreview = (id: string): void => {
    const before = addressOf(path, { open: null });
    navigate(addressOf(path, { open: id }));
    setPushedPreview({ step: historyStep(), before });
  };
  const closePreview = (): void => {
    const opened = pushedPreview;
    if (opened && opened.step === historyStep() && opened.before === addressOf(path, { open: null })) history.back();
    else setFile('');
  };
  const inspect = (entry: ListedFile): void => {
    remember(entry.id);
    if (entry.folder) goTo(entry.folder.id);
    else openPreview(entry.id);
  };

  const [renaming, setRenaming] = React.useState<ListedFile | null>(null);
  const [newName, setNewName] = React.useState('');
  const startRename = React.useCallback(
    (entry: ListedFile): void => {
      if (entry.folder) return;
      setRenaming(entry);
      setNewName(entry.name);
    },
    [setRenaming, setNewName],
  );
  const invalidName = (entry: ListedFile, name: string): string | undefined => {
    const next = name.trim();
    if (!next || next === '.' || next === '..' || /[/\\]/.test(next)) return 'Enter a file name without slashes.';
    const key = fileNameKey(next);
    if (contents(entry.location).some((other) => other.id !== entry.id && fileNameKey(other.name) === key))
      return 'A file with this name already exists.';
    if (uploadsUI.reserves(entry.location, key)) return 'An upload is already using this name.';
  };
  const canWrite = Boolean(folder && !folder.denied);
  const parent = folder?.parent;
  const crumbs = [];
  for (let ancestor = folder; ancestor; ancestor = ancestor.parent) {
    const id = ancestor.id;
    crumbs.unshift(
      ancestor === folder
        ? { label: ancestor.name }
        : {
            label: ancestor.name,
            href: folderAddress(id),
            onClick: (event: React.MouseEvent) => followFolder(id, event),
          },
    );
  }
  const clear = (): void => navigate(addressOf(path, { q: null, range: null }), { replace: true });
  const empty =
    !folder || folder.denied ? (
      <EmptyState
        level={2}
        tabIndex={-1}
        kind={folder ? 'no-access' : 'error'}
        title={folder ? 'You don’t have access to this folder' : 'Folder not found'}
        actions={
          <Button
            onClick={() => {
              const id = (parent ?? root).id;
              focusInFolder(id);
              goTo(id);
            }}
          >
            Back to files
          </Button>
        }
      >
        {folder ? 'Only the crewing team can open Crew records.' : 'It may have moved, or the link may be incorrect.'}
      </EmptyState>
    ) : searching || range ? (
      <EmptyState
        level={2}
        tabIndex={-1}
        kind="no-results"
        title="No files match"
        actions={<Button onClick={clear}>Clear filters</Button>}
      />
    ) : (
      <EmptyState
        level={2}
        tabIndex={-1}
        title="This folder is empty"
        actions={<Button onClick={uploadsUI.open}>Upload files</Button>}
      />
    );
  const count = `${number.format(shown.length)} ${shown.length === 1 ? 'entry' : 'entries'}`;
  const selected = countIds(selection, entries.length);
  const activeId = places[folderId];

  return (
    <AppShell
      product={{ name: 'Veldhaven Ferries', icon: <Waves /> }}
      title={folder?.name ?? 'Files'}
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
                onClick={(event) => followFolder(one.id, event)}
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
            <ToolbarButton key={id} icon={icon} pressed={view === id} onClick={() => setView(id)}>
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
                  if (id) {
                    if (openFile) setFile(id);
                    else openPreview(id);
                  }
                }}
                onOpenChange={(open) => {
                  if (!open) closePreview();
                }}
                actions={previewActions.bind(null, closePreview)}
              >
                <FileListing
                  key={`${folderId}:${view}`}
                  view={view}
                  files={shown}
                  searching={searching}
                  selection={selection}
                  onSelectionChange={choose}
                  defaultActiveId={byId.has(activeId ?? '') ? activeId : (openFile ?? undefined)}
                  onActiveIdChange={remember}
                  rootRef={attach}
                  active={byId.get(activeId ?? '')}
                  open={inspect}
                  rename={startRename}
                  empty={empty}
                  sort={sort}
                  onSortChange={(next) => setOrder(`${next.column}:${next.direction}`)}
                />
              </QuickLook>
            ),
            footer: (
              <StatusBar
                start={
                  <StatusBarItem>
                    <output>{count}</output>
                  </StatusBarItem>
                }
                end={
                  <>
                    {selected > 0 && <StatusBarItem>{number.format(selected)} selected</StatusBarItem>}
                    {uploadsUI.status}
                  </>
                }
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
        onOpenChangeComplete={(open) => {
          if (!open) focusWhenLost();
        }}
      >
        {renaming && (
          <Form
            onFormSubmit={() => {
              setNames((before) => ({ ...before, [renaming.id]: newName.trim() }));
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
                onSelect: () => setView(id),
              })),
            ],
          },
        ]}
      />
    </AppShell>
  );
}
