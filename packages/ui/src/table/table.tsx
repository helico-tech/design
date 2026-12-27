'use client';

// The roles look as if they say nothing new. On a phone the rows are blocks, and for a browser a block is no row any more.
/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role */

import * as React from 'react';
import { ContextMenu } from '../context-menu/context-menu';
import { collator, useLocale } from '../core/locale';
import type { StatusProps } from '../core/status';
import { useControlled } from '../core/use-controlled';
import { useOwnElement } from '../core/use-own-element';
import { useScrollTabStop } from '../core/use-scroll-tab-stop';
import { useDesign } from '../design/provider';
import { EmptyState } from '../empty-state/empty-state';
import { Icon } from '../icons/icon';
import { Skeleton } from '../skeleton/skeleton';
import type { tableSpec } from './table.spec';

type Attributes = typeof tableSpec.attributes;

export interface TableSort {
  /** The `id` of a column. */
  column: string;
  direction: 'ascending' | 'descending';
}

export interface TableColumn<Row> {
  id: string;
  /** Plain text: on a phone it also stands before each value. */
  header: string;
  /** For a column that explains itself, such as one with buttons. People who hear the page still get it. */
  headerHidden?: boolean;
  cell: (row: Row) => React.ReactNode;
  /** `end` for numbers. Their digits then stand below each other. */
  align?: (typeof tableSpec.axes.align)[number];
  /** Makes the column sortable by this value. Rows without a value come last, in both directions. */
  sortBy?: (row: Row) => Date | number | string | null | undefined;
  /** Below the column, from all rows: a sum or a count. */
  footer?: (rows: readonly Row[]) => React.ReactNode;
  /** The column with the name of the row. It is the first one, unless another says so. */
  rowHeader?: boolean;
  /** `fit` is no wider than what is in it, `fill` takes the room that is left. */
  width?: Attributes['width'][number];
  /** Leaves the column out when the table is narrower than this. For facts that people also find elsewhere. */
  hideBelow?: Attributes['hide-below'][number];
  /** When rows are blocks, this value stands beside the name of the row. For its status. */
  aside?: boolean;
}

/** `aria-*` is about the table, and the other props go to the box around it. */
export interface TableProps<Row> extends Omit<React.ComponentProps<'div'>, 'aria-label' | 'children'> {
  /** What the rows are, for example "Crossings today". */
  label: string;
  columns: readonly TableColumn<Row>[];
  rows: readonly Row[];
  getRowId: (row: Row) => string;
  sort?: TableSort | null;
  defaultSort?: TableSort | null;
  onSortChange?: (sort: TableSort) => void;
  /** `false` when the rows come in the right order from a server. */
  sortRows?: boolean;
  /**
   * Makes each row a link. The name of the row is the link, and a click elsewhere in the row does the same, also with a key
   * or the middle button that open a new tab.
   */
  rowHref?: (row: Row) => string | undefined;
  /** Makes each row a button. With `rowHref` it runs before the link, and can stop it with `preventDefault`. */
  onRowPress?: (row: Row, event: React.MouseEvent) => void;
  /**
   * What people can do with a row, as in a `Menu`. It opens with the other button, the menu key or a long press. Nothing on
   * the screen says so, so the same actions must also stand elsewhere.
   */
  rowMenu?: (row: Row) => React.ReactNode;
  /** The id of the row that is open, for example in the inspector. */
  selected?: string | null;
  /** For rows that are late, wrong or cancelled. */
  rowStatus?: (row: Row) => StatusProps | undefined;
  /** Leave it out for the row of the density. `lg` and `xl` have room for two lines. */
  rowHeight?: Attributes['row-height'][number];
  /** The names of the columns stay while the page scrolls. Not when the columns have no room and scroll sideways. */
  stickyHeader?: boolean;
  /** The table takes the height of its parent and scrolls by itself. Without it the page scrolls. */
  fill?: boolean;
  /** Rows of the right height until the first ones are there. Later the old rows stay, and look as if they wait. */
  loading?: boolean;
  /** An `EmptyState` that says why there are no rows. */
  empty?: React.ReactNode;
  /**
   * On a phone each row becomes a block with the name of the column before each value. `table` keeps the columns, to
   * compare numbers, and scrolls sideways, as a table that is too wide does everywhere.
   */
  narrow?: Attributes['narrow'][number];
}

/** What does something itself, also when it is no control of the browser. A click on it is not a click on the row. */
const controls = 'a, button, input, select, textarea, label, summary, [tabindex], [contenteditable]';

/** The row that people press beside its link and its controls. */
function pressedRow(event: React.MouseEvent<HTMLElement>): Element | undefined {
  const { target, currentTarget } = event;
  // Popups are elsewhere in the page, and React still sends their clicks here.
  if (!(target instanceof Element) || !currentTarget.contains(target)) return;
  const row = target.closest('[data-slot="table-row"]');
  const control = target.closest(controls);
  // Around the table there can also be one, such as a dialog that takes the focus.
  if (event.defaultPrevented || !row || (control && row.contains(control))) return;
  // People also select text, to copy it.
  const selection = document.getSelection();
  if (selection?.isCollapsed === false && selection.containsNode(row, true)) return;
  return row;
}

/** Skeletons: enough to see that it is a list. */
const loadingRows = [0, 1, 2, 3, 4];

const isMissing = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  value === '' ||
  Number.isNaN(value) ||
  (value instanceof Date && Number.isNaN(value.getTime()));

function sorted<Row>(
  rows: readonly Row[],
  columns: readonly TableColumn<Row>[],
  sort: TableSort | null,
  locale: Intl.LocalesArgument,
): readonly Row[] {
  const by = sort && columns.find(({ id }) => id === sort.column)?.sortBy;
  if (!by) return rows;
  const words = collator(locale);
  const sign = sort.direction === 'ascending' ? 1 : -1;
  return rows
    .map((row) => ({ row, value: by(row) }))
    .toSorted((a, b) => {
      const missing = Number(isMissing(a.value)) - Number(isMissing(b.value));
      if (missing !== 0 || isMissing(a.value)) return missing;
      const [first, second] = [a.value, b.value];
      return (
        sign *
        (typeof first === 'string' && typeof second === 'string'
          ? words.compare(first, second)
          : Number(first) - Number(second))
      );
    })
    .map(({ row }) => row);
}

/** What the cells of a column have in common, in the head, in the rows and in the footer. */
function cellAttributes<Row>(column: TableColumn<Row>, sort: TableSort | null): Record<string, string | undefined> {
  return {
    'data-align': column.align ?? 'start',
    'data-width': column.width,
    'data-hide-below': column.hideBelow,
    'data-sorted': sort?.column === column.id ? sort.direction : undefined,
  };
}

/** What a cell needs for its place when rows are blocks. */
const blockAttributes = <Row,>(column: TableColumn<Row>): Record<string, string | undefined> => ({
  'data-label': column.headerHidden ? undefined : column.header,
  'data-aside': column.aside ? '' : undefined,
});

/** `true` when the columns together are wider than the place of the table. */
function useIsWide(element: HTMLElement | null): boolean {
  const [isWide, setIsWide] = React.useState(false);
  React.useLayoutEffect(() => {
    const grid = element?.querySelector<HTMLElement>('[data-slot="table-grid"]');
    if (!element || !grid) return;
    // A pixel of room, because a browser rounds.
    const update = (): void => setIsWide(grid.offsetWidth > element.clientWidth + 1);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    observer.observe(grid);
    return () => observer.disconnect();
  }, [element]);
  return isWide;
}

interface RowProps<Row> {
  row: Row;
  columns: readonly TableColumn<Row>[];
  headerId: string;
  sort: TableSort | null;
  href: string | undefined;
  onPress: ((row: Row, event: React.MouseEvent) => void) | undefined;
  selected: boolean;
  menuOpen: boolean;
  tone: StatusProps['tone'];
  struck: string | undefined;
}

function TableRow<Row>({
  row,
  columns,
  headerId,
  sort,
  href,
  onPress,
  selected,
  menuOpen,
  tone = 'neutral',
  struck,
}: RowProps<Row>): React.ReactElement {
  const current = selected || undefined;
  const pressable = href !== undefined || onPress !== undefined;
  const nameOf = (column: TableColumn<Row>): React.ReactNode => {
    let name = column.cell(row);
    if (struck) {
      name = (
        <>
          <s>{name}</s> <span data-visually-hidden="">{struck}</span>
        </>
      );
    }
    const press = onPress && ((event: React.MouseEvent) => onPress(row, event));
    if (href !== undefined) {
      return (
        <a href={href} onClick={press} aria-current={current} data-slot="table-link">
          {name}
        </a>
      );
    }
    if (!press) return name;
    return (
      <button type="button" onClick={press} aria-current={current} data-slot="table-link">
        {name}
      </button>
    );
  };
  return (
    <tr
      role="row"
      data-slot="table-row"
      data-tone={tone}
      data-pressable={pressable ? '' : undefined}
      data-selected={selected ? '' : undefined}
      data-struck={struck ? '' : undefined}
      data-popup-open={menuOpen ? '' : undefined}
      aria-current={pressable ? undefined : current}
    >
      {columns.map((column) =>
        column.id === headerId ? (
          <th
            key={column.id}
            role="rowheader"
            scope="row"
            data-slot="table-cell"
            data-row-header=""
            {...cellAttributes(column, sort)}
          >
            {nameOf(column)}
          </th>
        ) : (
          <td
            key={column.id}
            role="cell"
            data-slot="table-cell"
            {...blockAttributes(column)}
            {...cellAttributes(column, sort)}
          >
            {column.cell(row)}
          </td>
        ),
      )}
    </tr>
  );
}

/** Choosing a row changes two rows, not five hundred. */
const MemoRow = React.memo(TableRow) as typeof TableRow;

/**
 * The same facts about many things, in rows that people compare, sort and open. Up to about 500 rows. For one thing use
 * `DescriptionList`, for things that are not compared `ItemGroup`.
 *
 * Give `columns` that stay the same between renders: rows that did not change are then skipped.
 */
export function Table<Row>({
  label,
  columns,
  rows,
  getRowId,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  sortRows = true,
  rowHref,
  onRowPress,
  rowMenu,
  selected = null,
  rowStatus,
  rowHeight,
  stickyHeader = true,
  fill = false,
  loading = false,
  empty,
  narrow = 'blocks',
  ref,
  ...props
}: TableProps<Row>): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const [given, setSort] = useControlled<TableSort | null>(sortProp, defaultSort);
  // An app that keeps it in the address makes a new object each time, and a new function for a press.
  const [sortColumn, sortDirection] = [given?.column, given?.direction];
  const sort = React.useMemo<TableSort | null>(
    () => (sortColumn !== undefined && sortDirection ? { column: sortColumn, direction: sortDirection } : null),
    [sortColumn, sortDirection],
  );
  const pressRef = React.useRef(onRowPress);
  React.useLayoutEffect(() => {
    pressRef.current = onRowPress;
  });
  const press = React.useCallback((row: Row, event: React.MouseEvent) => pressRef.current?.(row, event), []);
  const [element, setRoot] = useOwnElement(ref);
  const isStop = useScrollTabStop(element);
  const isWide = useIsWide(element);
  /** The link in a row cannot lie over the whole row, because not every browser can place it there. */
  const pressRow = (event: React.MouseEvent<HTMLElement>): void => {
    const row = pressedRow(event);
    const link = row?.querySelector<HTMLElement>('[data-slot="table-link"]');
    if (!row || !link) return;
    const { ctrlKey, metaKey, shiftKey, altKey } = event;
    if (link instanceof HTMLAnchorElement && (ctrlKey || metaKey || shiftKey || event.type === 'auxclick')) {
      // Firefox only opens a tab for a click of a person, and not for the one below. The middle button is no click, and
      // `onRowPress` does not hear it on the link either.
      const place = [...event.currentTarget.children].indexOf(row);
      if (event.type === 'click') onRowPress?.(shown[place]!, event);
      if (!event.defaultPrevented) window.open(link.href, '_blank', 'noopener');
      return;
    }
    link.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey, metaKey, shiftKey, altKey }),
    );
  };
  const [menu, setMenu] = React.useState<{ row: string; open: boolean }>();
  /** Runs before the menu opens, also for a finger: then there is no event of the other button. */
  const aim = (event: React.MouseEvent<HTMLElement> | React.TouchEvent<HTMLElement>): void => {
    const { target, currentTarget } = event;
    // Popups are elsewhere in the page, and React still sends their events here.
    if (!(target instanceof Element) || !currentTarget.contains(target)) return;
    const row = shown[[...currentTarget.children].findIndex((child) => child.contains(target))];
    if (row) setMenu({ row: getRowId(row), open: false });
    // Without rows there is nothing to do, and the browser has its own menu.
    else event.stopPropagation();
  };
  const headerId = (columns.find(({ rowHeader }) => rowHeader) ?? columns[0])?.id ?? '';
  const shown = sortRows ? sorted(rows, columns, sort, locale) : rows;
  const hasFooter = columns.some(({ footer }) => footer);
  const cell = (column: TableColumn<Row>): Record<string, string | undefined> => cellAttributes(column, sort);
  // On the box around the table nobody would hear it.
  const [around, said]: Record<string, unknown>[] = [{}, {}];
  for (const [name, value] of Object.entries(props)) (name.startsWith('aria-') ? said : around)![name] = value;

  const menuRow = shown.find((row) => getRowId(row) === menu?.row);
  const bodyRows = (
    <>
      {shown.map((row) => {
        const id = getRowId(row);
        const status = rowStatus?.(row);
        return (
          <MemoRow
            key={id}
            row={row}
            columns={columns}
            headerId={headerId}
            sort={sort}
            href={rowHref?.(row)}
            onPress={onRowPress && press}
            selected={id === selected}
            menuOpen={menu?.open === true && id === menu.row}
            tone={status?.tone}
            struck={status?.struck}
          />
        );
      })}
      {shown.length === 0 && loading
        ? loadingRows.map((row) => (
            <tr key={row} role="row" data-slot="table-row" data-tone="neutral" aria-hidden="true">
              {columns.map((column) => (
                <td
                  key={column.id}
                  role="cell"
                  data-slot="table-cell"
                  data-row-header={column.id === headerId ? '' : undefined}
                  {...(column.id === headerId ? undefined : blockAttributes(column))}
                  {...cell(column)}
                >
                  <Skeleton width={column.id === headerId ? 'lg' : 'md'} />
                </td>
              ))}
            </tr>
          ))
        : null}
      {shown.length === 0 && !loading ? (
        <tr role="row">
          <td role="cell" colSpan={columns.length} data-slot="table-empty">
            {empty ?? <EmptyState size="sm" title={strings.noRows} />}
          </td>
        </tr>
      ) : null}
    </>
  );
  const bodyProps: React.ComponentProps<'tbody'> = {
    role: 'rowgroup',
    onClick: rowHref || onRowPress ? pressRow : undefined,
    // Where the middle button scrolls, the browser would take the press before the row hears it. Not so on a link.
    onMouseDown: rowHref ? (event) => event.button === 1 && pressedRow(event) && event.preventDefault() : undefined,
    onAuxClick: rowHref ? (event) => event.button === 1 && pressRow(event) : undefined,
  };
  // The links and buttons in the rows do the same for a keyboard.
  const body = rowMenu ? (
    <ContextMenu
      render={<tbody {...bodyProps} data-slot="table-body" onContextMenuCapture={aim} onTouchStartCapture={aim} />}
      items={menuRow === undefined ? null : rowMenu(menuRow)}
      onOpenChange={(open) => setMenu((before) => before && { ...before, open })}
    >
      {bodyRows}
    </ContextMenu>
  ) : (
    <tbody {...bodyProps} data-slot="table-body">
      {bodyRows}
    </tbody>
  );

  return (
    <div
      // A part that scrolls and has a stop needs a name.
      {...(isStop ? { role: 'region', 'aria-label': label, tabIndex: 0 } : {})}
      {...around}
      ref={setRoot}
      data-slot="table"
      data-narrow={narrow}
      data-row-height={rowHeight}
      data-fill={fill ? '' : undefined}
      data-sticky={stickyHeader ? '' : undefined}
      data-wide={isWide ? '' : undefined}
      data-loading={loading ? '' : undefined}
    >
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- An `output` belongs to a form. */}
      <span role="status" data-visually-hidden="">
        {loading ? strings.loading : null}
      </span>
      <table role="table" data-slot="table-grid" aria-label={label} {...said} aria-busy={loading || undefined}>
        <thead role="rowgroup" data-slot="table-head">
          <tr role="row">
            {columns.map((column) => {
              const direction = sort?.column === column.id ? sort.direction : undefined;
              const words = column.headerHidden ? <span data-visually-hidden="">{column.header}</span> : column.header;
              return (
                <th
                  key={column.id}
                  role="columnheader"
                  scope="col"
                  aria-sort={direction}
                  data-slot="table-head-cell"
                  {...cell(column)}
                >
                  {column.sortBy ? (
                    <button
                      type="button"
                      data-slot="table-sort"
                      onClick={() => {
                        const next: TableSort = {
                          column: column.id,
                          direction: direction === 'ascending' ? 'descending' : 'ascending',
                        };
                        setSort(next);
                        onSortChange?.(next);
                      }}
                    >
                      {words}
                      <span data-slot="table-sort-icon">
                        <Icon
                          name={
                            direction === undefined
                              ? 'sort'
                              : direction === 'ascending'
                                ? 'sortAscending'
                                : 'sortDescending'
                          }
                        />
                      </span>
                    </button>
                  ) : (
                    words
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        {body}
        {hasFooter && shown.length > 0 ? (
          <tfoot role="rowgroup" data-slot="table-foot">
            <tr role="row">
              {columns.map((column) => (
                <td
                  key={column.id}
                  role="cell"
                  data-slot="table-cell"
                  data-label={column.footer && !column.headerHidden ? column.header : undefined}
                  {...cell(column)}
                >
                  {column.footer?.(shown)}
                </td>
              ))}
            </tr>
          </tfoot>
        ) : null}
      </table>
    </div>
  );
}
