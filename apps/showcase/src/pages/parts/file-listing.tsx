import {
  ContextMenu,
  DescriptionList,
  FileIcon,
  IconButton,
  Image,
  type IdSet,
  Menu,
  MenuItem,
  RelativeTime,
  Stack,
  type TableSort,
  Text,
} from '@helico-tech/ui';
import { CollectionGrid } from '@helico-tech/ui/list';
import { DataTable, type DataTableColumn } from '@helico-tech/ui/table';
import { Ellipsis, Pencil } from 'lucide-react';
import * as React from 'react';
import type { Entry, Folder } from '../../data/files';
import { kilobytes } from '../../data/formats';

export type FileView = 'list' | 'icons' | 'gallery';
export interface ListedFile extends Entry {
  location: Folder;
}
const size = new Intl.NumberFormat('en-GB', kilobytes);
export const idOf = ({ id }: Entry): string => id;
export const nameOf = ({ name }: Entry): string => name;

function EntryIcon({ entry, large = false }: { entry: Entry; large?: boolean }): React.ReactElement {
  return (
    <FileIcon name={entry.name} kind={entry.folder ? 'folder' : undefined} size={large ? 'lg' : 'sm'} decorative />
  );
}
function When({ day }: { day: string }): React.ReactElement {
  return <RelativeTime date={day} mode="date" format={{ dateStyle: 'medium' }} timeZone="UTC" />;
}

const folderColumn: DataTableColumn<ListedFile> = {
  id: 'location',
  header: 'Folder',
  size: 160,
  cell: ({ location }) => location.name,
};
export const fileColumns: readonly DataTableColumn<ListedFile>[] = [
  {
    id: 'name',
    header: 'Name',
    rowHeader: true,
    sortBy: nameOf,
    minSize: 160,
    cell: (entry) => (
      <Stack direction="row" align="center" gap="xs">
        <EntryIcon entry={entry} />
        <bdi>{entry.name}</bdi>
      </Stack>
    ),
  },
  {
    id: 'changed',
    header: 'Changed',
    sortBy: ({ changed }) => changed,
    size: 125,
    cell: ({ changed }) => <When day={changed} />,
  },
  {
    id: 'size',
    header: 'Size',
    sortBy: ({ bytes }) => bytes ?? 0,
    size: 112,
    align: 'end',
    cell: ({ bytes }) => (bytes === undefined ? '—' : size.format(bytes / 1000)),
  },
];

function renameItem(entry: ListedFile | undefined, rename: (entry: ListedFile) => void): React.ReactNode {
  return entry && !entry.folder ? (
    <MenuItem icon={<Pencil />} onClick={() => rename(entry)}>
      Rename
    </MenuItem>
  ) : null;
}
function FileMenu({ entry, rename }: { entry: ListedFile; rename: (entry: ListedFile) => void }): React.ReactNode {
  if (entry.folder) return null;
  return (
    <Menu trigger={<IconButton label={`More actions for ${entry.name}`} icon={<Ellipsis />} />}>
      {renameItem(entry, rename)}
    </Menu>
  );
}

const drawFileMenu = (rename: (entry: ListedFile) => void, entry: ListedFile): React.ReactNode => (
  <FileMenu entry={entry} rename={rename} />
);

interface FileListingProps {
  view: FileView;
  files: readonly ListedFile[];
  searching: boolean;
  selection: IdSet;
  onSelectionChange: (selection: IdSet) => void;
  defaultActiveId: string | undefined;
  onActiveIdChange: (id: string) => void;
  rootRef: React.Ref<HTMLDivElement>;
  active: ListedFile | undefined;
  open: (entry: ListedFile) => void;
  rename: (entry: ListedFile) => void;
  empty: React.ReactNode;
  sort: TableSort | null;
  onSortChange: (sort: TableSort) => void;
}

export function FileListing({
  view,
  files,
  searching,
  selection,
  onSelectionChange,
  defaultActiveId,
  onActiveIdChange,
  rootRef,
  active,
  open,
  rename,
  empty,
  sort,
  onSortChange,
}: FileListingProps): React.ReactElement {
  const [context, setContext] = React.useState<ListedFile>();
  const columns = React.useMemo(() => {
    const actions: DataTableColumn<ListedFile> = {
      id: 'actions',
      header: 'Actions',
      headerHidden: true,
      size: 58,
      minSize: 48,
      cell: drawFileMenu.bind(null, rename),
    };
    return [...fileColumns, ...(searching ? [folderColumn] : []), actions];
  }, [rename, searching]);
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (
      !event.currentTarget.contains(event.target as Node) ||
      event.defaultPrevented ||
      event.key !== 'F2' ||
      !active ||
      active.folder
    )
      return;
    event.preventDefault();
    rename(active);
  };
  const shared = {
    fill: true,
    empty,
    selection,
    onSelectionChange,
    defaultActiveId,
    onActiveIdChange,
    ref: rootRef,
    onKeyDown,
  };
  if (view === 'list')
    return (
      <DataTable
        {...shared}
        label="Files in this folder"
        columns={columns}
        rows={files}
        getRowId={idOf}
        rowHeight="sm"
        selectable
        onRowPress={open}
        rowMenu={(entry) => renameItem(entry, rename)}
        sort={sort}
        sortRows={false}
        onSortChange={onSortChange}
      />
    );
  const aim = (event: React.SyntheticEvent): void => {
    const row = event.target instanceof Element ? event.target.closest('[role="row"]') : null;
    if (!event.currentTarget.contains(row)) return;
    const entry = files[Number(row?.getAttribute('aria-rowindex')) - 1];
    if (!entry || entry.folder) event.stopPropagation();
    setContext(entry);
  };
  const gallery = view === 'gallery';
  return (
    <ContextMenu
      items={renameItem(context, rename)}
      render={
        <CollectionGrid
          {...shared}
          label={gallery ? 'File gallery' : 'File icons'}
          items={files}
          getKey={idOf}
          getName={nameOf}
          onContextMenuCapture={aim}
          onTouchStartCapture={aim}
          renderItem={(entry) => ({
            media: (
              <Stack gap="xs" align="center">
                {gallery && entry.picture ? (
                  <Image src={entry.picture} width={1600} height={900} alt="" />
                ) : (
                  <EntryIcon entry={entry} large />
                )}
                <FileMenu entry={entry} rename={rename} />
              </Stack>
            ),
            description: searching ? (
              entry.location.name
            ) : gallery ? (
              entry.remote ? (
                'Not downloaded'
              ) : (
                <When day={entry.changed} />
              )
            ) : undefined,
          })}
          itemSize={gallery ? 180 : 152}
          layout={gallery ? 'tiles' : 'icons'}
          selectionMode="multiple"
          boxes
          onOpen={open}
        />
      }
    />
  );
}

export function filePreview(entry: ListedFile): React.ReactElement {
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
          { label: 'Folder', value: entry.location.name },
          { label: 'Changed', value: <When day={entry.changed} /> },
          { label: 'Size', value: entry.bytes === undefined ? 'Folder' : size.format(entry.bytes / 1000) },
        ]}
      />
    </Stack>
  );
}
