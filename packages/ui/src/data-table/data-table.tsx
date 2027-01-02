'use client';

// The roles look as if they say nothing new. On a phone the rows are blocks, and for a browser a block is no row any more.
/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role */

import { mergeProps } from '@base-ui/react/merge-props';
import * as React from 'react';
import { Checkbox } from '../checkbox/checkbox';
import { ContextMenu } from '../context-menu/context-menu';
import { firstChosen, everything, hasId, type IdSet, nothing, withIds } from '../core/id-set';
import { type DetailLine, type GroupLine, type Line, makeLines } from '../core/lines';
import { numberFormatter, useLocale } from '../core/locale';
import { useMoved } from '../core/drag-handle';
import { MoreButton } from '../core/more-button';
import { useOneTabStop } from '../core/one-tab-stop';
import { type DropPlace, moveBeside } from '../core/order';
import { sortedBy } from '../core/sort-rows';
import type { StatusProps } from '../core/status';
import { SelectionStatus } from '../core/selection-status';
import { useAskMore } from '../core/use-ask-more';
import { useChoice } from '../core/use-choice';
import { useControlled } from '../core/use-controlled';
import { useDragLines } from '../core/use-drag-lines';
import { useElementWidth } from '../core/use-element-width';
import { useHydrated } from '../core/use-hydrated';
import { type LinePlace, useLineFocus } from '../core/use-line-focus';
import { useOwnElement } from '../core/use-own-element';
import { useVirtualLines } from '../core/use-virtual-lines';
import { useDesign } from '../design/provider';
import { useResolvedTokens } from '../design/use-resolved-tokens';
import { EmptyState } from '../empty-state/empty-state';
import { Icon } from '../icons/icon';
import { Skeleton } from '../skeleton/skeleton';
import { pressedRow, type TableSort } from '../table/table';
import { cellFields } from './cell-editor';
import { type ColumnActions, ColumnHead } from './column-head';
import {
  type ColumnState,
  type DataTableColumn,
  lastFrozen,
  moveColumn,
  nameColumnOf,
  orderColumns,
  shownColumns,
  sizeColumns,
} from './columns';
import {
  cellPlace,
  frozenProps,
  MemoDataTableRow,
  type OpenEdit,
  type RowActions,
  useLineElement,
} from './data-table-row';
import type { dataTableSpec } from './data-table.spec';

type Attributes = typeof dataTableSpec.attributes;

export interface DataTableGroups<Row> {
  /** The id of the group of a row. The groups stand in the order in which their first rows come in `rows`. */
  of: (row: Row) => string;
  /** The name of the group. Without it that is its id. */
  label?: (group: string, rows: readonly Row[]) => React.ReactNode;
  /** The ids of the open groups. All of them at the start. */
  open?: IdSet;
  defaultOpen?: IdSet;
  onOpenChange?: (open: IdSet) => void;
}

/** `aria-*` is about the table, and the other props go to the box around it. */
export interface DataTableProps<Row> extends Omit<React.ComponentProps<'div'>, 'aria-label' | 'children'> {
  /** What the rows are, for example "Customers". */
  label: string;
  /** The same array between renders, or every row is drawn again. */
  columns: readonly DataTableColumn<Row>[];
  /** On paper all of them come out up to 1,000, and of more only those on the screen: then offer a file too. */
  rows: readonly Row[];
  getRowId: (row: Row) => string;

  sort?: TableSort | null;
  defaultSort?: TableSort | null;
  onSortChange?: (sort: TableSort) => void;
  /** `false` when the rows come in the right order from a server. */
  sortRows?: boolean;

  /** Order, sizes and what is hidden and stays in view. Give it to a `ColumnPicker` too. */
  columnState?: ColumnState;
  defaultColumnState?: ColumnState;
  onColumnStateChange?: (state: ColumnState) => void;

  /** Puts rows together under a line with a name. */
  groups?: DataTableGroups<Row>;
  /** Rows inside a row. `undefined`: nobody has asked for them yet, and `canOpen` says whether there are any. */
  getChildren?: (row: Row) => readonly Row[] | null | undefined;
  canOpen?: (row: Row) => boolean;
  /** What a row shows below itself, as wide as the table. */
  renderDetail?: (row: Row) => React.ReactNode;
  /** The ids of the open rows. None at the start. */
  open?: IdSet;
  defaultOpen?: IdSet;
  onOpenChange?: (open: IdSet) => void;

  /**
   * Whether people can choose rows, or which ones. A box stands before each. The space bar chooses too, and a press with Ctrl
   * or Command, but not on the rows of `rowHref`.
   */
  selectable?: boolean | ((row: Row) => boolean);
  /** Ids. It stays as it is when the rows are sorted or filtered. */
  selection?: IdSet;
  defaultSelection?: IdSet;
  onSelectionChange?: (selection: IdSet) => void;
  /** Show a remembered item as the first tab stop without taking focus when the view mounts. */
  defaultActiveId?: string;
  /** The id of the item that received focus. */
  onActiveIdChange?: (id: string) => void;

  /** Makes each row a link, as in a `Table`. */
  rowHref?: (row: Row) => string | undefined;
  /** Enter or a press opens the row. With `rowHref` it runs before the link, and can stop it with `preventDefault`. */
  onRowPress?: (row: Row, event: React.MouseEvent) => void;
  /** The id of the row that is open now, for example in a `SidePanel`. */
  current?: string | null;
  /** What people can do with a row, as in a `Menu`. The same actions must also stand elsewhere. */
  rowMenu?: (row: Row) => React.ReactNode;
  /** For rows that are late, wrong or cancelled. */
  rowStatus?: (row: Row) => StatusProps | undefined;

  /**
   * A cell of a column with `edit` got another value. Return why it cannot be saved, or nothing when it is. While a promise is
   * on its way people can change another cell, and then the reason is not shown here: tell it in a `Toast` too.
   */
  onCellEdit?: (row: Row, column: string, value: string) => Promise<string | void> | string | void;

  /** Leave it out for the row of the density. */
  rowHeight?: Attributes['row-height'][number];
  lines?: (typeof dataTableSpec.axes.lines)[number];
  /** The table takes the height of its parent. Without it the table is as high as its rows, up to the height of the window. */
  fill?: boolean;
  /** On a phone each row becomes a block, as in a `Table`. `table` keeps the columns, and only the name stays in view. */
  narrow?: Attributes['narrow'][number];

  /** Skeletons until the first rows are there. Later the old rows stay, and look as if they wait. */
  loading?: boolean;
  /** An `EmptyState` that says why there are no rows. Also for an error, with `kind="error"` and `onRetry`. */
  empty?: React.ReactNode;
  /** How many rows there are, also on the server. For people who hear the page. */
  total?: number;
  /** There are more rows on the server. `onMore` runs when people come near the last one, and with the button after a failure. */
  more?: 'failed' | 'loading' | 'ready';
  onMore?: () => void;
}

const asGiven: ColumnState = {};
const loadingRows = [0, 1, 2, 3, 4, 5, 6, 7];
/** The column with the boxes, in pixels. Room for a finger. */
const boxColumn = 44;
/** The lines that people can come near before more rows are asked for. */
const nearEnd = 20;

/** The first render of a server and of the browser must be the same, so nothing here reads the window. */
function useIsBlocks(grid: HTMLElement | null, width: number | null, narrow: string): boolean {
  const [isBlocks, setIsBlocks] = React.useState(false);
  React.useLayoutEffect(() => {
    // `structure.css` decides at which width, in one place.
    // oxlint-disable-next-line react/set-state-in-effect
    if (grid && width !== null) setIsBlocks(getComputedStyle(grid).display === 'block');
  }, [grid, width, narrow]);
  return isBlocks;
}

/** Writes where the columns stand that stay in view, and says when something lies below them. */
function useFrozenColumns(root: HTMLElement | null, scroller: HTMLElement | null, offsets: string): void {
  // Before the rows are measured. All cells inherit these, so after that the browser would do the styles of all of them twice.
  React.useInsertionEffect(() => {
    if (!root) return;
    const list = offsets.split(' ');
    for (const [index, offset] of list.entries()) root.style.setProperty(`--ui-frozen-${index}`, `${offset}px`);
    // The last one is where the columns begin that do not stay.
    root.style.setProperty('--ui-frozen-room', `${list.at(-1)}px`);
  }, [root, offsets]);
  React.useLayoutEffect(() => {
    if (!root || !scroller) return;
    // Not in the state: it would draw the table again for each step.
    const update = (): void => {
      root.toggleAttribute('data-shifted', Math.abs(scroller.scrollLeft) > 1);
    };
    update();
    scroller.addEventListener('scroll', update, { passive: true });
    return () => scroller.removeEventListener('scroll', update);
  }, [root, scroller]);
}

interface GroupRowProps<Row> {
  line: GroupLine<Row>;
  index: number;
  span: number;
  label: React.ReactNode;
  isActive: boolean;
  actions: RowActions<Row>;
}

function GroupRow<Row>({ line, index, span, label, isActive, actions }: GroupRowProps<Row>): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const ref = useLineElement(line.key, actions);
  const id = React.useId();
  return (
    <tr
      ref={ref}
      role="row"
      tabIndex={isActive ? 0 : -1}
      aria-rowindex={index + 2}
      aria-level={1}
      aria-expanded={line.isOpen}
      data-slot="data-table-group"
      data-index={index}
    >
      <td role="gridcell" colSpan={span}>
        <button
          type="button"
          id={`${id}-toggle`}
          aria-label={strings.expand}
          aria-labelledby={`${id}-toggle ${id}-name`}
          aria-expanded={line.isOpen}
          data-slot="data-table-toggle"
          data-open={line.isOpen ? '' : undefined}
          onClick={() => actions.toggleGroup(line.group)}
        >
          <Icon name="disclosure" />
        </button>
        <span id={`${id}-name`} data-slot="data-table-group-name">
          {label}
        </span>
        <span data-slot="data-table-group-count">{numberFormatter(locale).format(line.rows.length)}</span>
      </td>
    </tr>
  );
}

interface DetailRowProps {
  line: DetailLine<unknown>;
  index: number;
  span: number;
  isActive: boolean;
  actions: Pick<RowActions<never>, 'measure' | 'register'>;
  children: React.ReactNode;
}

function DetailRow({ line, index, span, isActive, actions, children }: DetailRowProps): React.ReactElement {
  const ref = useLineElement(line.key, actions);
  return (
    <tr
      ref={ref}
      role="row"
      tabIndex={isActive ? 0 : -1}
      aria-rowindex={index + 2}
      aria-level={line.level}
      data-index={index}
    >
      <td role="gridcell" colSpan={span} data-slot="data-table-detail">
        {children}
      </td>
    </tr>
  );
}

/** One edit at a time, and an answer that comes after people began another one is ignored. */
function useEdit<Row>(
  columns: readonly DataTableColumn<Row>[],
  getRowId: (row: Row) => string,
  onCellEdit: DataTableProps<Row>['onCellEdit'],
): { edit: OpenEdit | null; start: (row: Row, column: DataTableColumn<Row>) => void } & Pick<
  RowActions<Row>,
  'cancelEdit' | 'keepDraft' | 'lastDraft' | 'save'
> {
  const [edit, setEdit] = React.useState<OpenEdit | null>(null);
  const draft = React.useRef<string | null>(null);
  const asked = React.useRef(0);
  const finish = (number: number, key: string, column: string, value: string, problem: string | void): void => {
    if (number !== asked.current) return;
    setEdit(typeof problem === 'string' ? { key, column, value, problem, isSaving: false } : null);
  };
  return {
    edit,
    keepDraft: (value) => {
      draft.current = value;
    },
    lastDraft: () => draft.current,
    start: (row, column) => {
      if (edit?.key === getRowId(row) && edit.column === column.id) return;
      asked.current += 1;
      draft.current = null;
      const value = column.edit?.value(row) ?? '';
      setEdit({ key: getRowId(row), column: column.id, value, problem: undefined, isSaving: false });
    },
    cancelEdit: () => {
      // It is on its way and nobody can stop it. If it is refused, people must see that.
      if (edit?.isSaving) return;
      asked.current += 1;
      setEdit(null);
    },
    save: (row, columnId, value) => {
      const column = columns.find(({ id }) => id === columnId);
      const key = getRowId(row);
      if (edit?.isSaving && edit.key === key && edit.column === columnId) return;
      asked.current += 1;
      const number = asked.current;
      if (value === column?.edit?.value(row)) {
        setEdit(null);
        return;
      }
      const answer = column?.edit?.check?.(value, row) ?? onCellEdit?.(row, columnId, value);
      if (!(answer instanceof Promise)) {
        finish(number, key, columnId, value, answer);
        return;
      }
      setEdit({ key, column: columnId, value, problem: undefined, isSaving: true });
      answer.then(
        (problem) => finish(number, key, columnId, value, problem),
        (error: unknown) => finish(number, key, columnId, value, error instanceof Error ? error.message : ''),
      );
    },
  };
}

/**
 * A table for work: thousands of rows that people sort, choose, open and change, with the keyboard as in a list. Only the
 * rows on the screen are in the page. For up to about 500 rows that people only read or open use `Table`, which is lighter
 * and needs no height.
 */
export function DataTable<Row>({
  label,
  columns,
  rows,
  getRowId,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  sortRows = true,
  columnState: columnStateProp,
  defaultColumnState,
  onColumnStateChange,
  groups,
  getChildren,
  canOpen,
  renderDetail,
  open: openProp,
  defaultOpen = nothing,
  onOpenChange,
  selectable = false,
  selection: selectionProp,
  defaultSelection = nothing,
  onSelectionChange,
  defaultActiveId,
  onActiveIdChange,
  rowHref,
  onRowPress,
  current = null,
  rowMenu,
  rowStatus,
  onCellEdit,
  rowHeight,
  lines: linesLook = 'rows',
  fill: fills = false,
  narrow = 'blocks',
  loading = false,
  empty,
  total,
  more,
  onMore,
  ref,
  ...props
}: DataTableProps<Row>): React.ReactElement {
  const { direction, strings } = useDesign();
  const locale = useLocale();
  const hydrated = useHydrated();
  const selectId = React.useId();
  const [root, setRoot] = useOwnElement(ref);
  const [scroller, setScroller] = React.useState<HTMLElement | null>(null);
  const [grid, setGrid] = React.useState<HTMLElement | null>(null);
  const [head, setHead] = React.useState<HTMLElement | null>(null);

  // An app that keeps it in the address makes a new object each time.
  const [givenSort, setSort] = useControlled<TableSort | null>(sortProp, defaultSort, (next) => {
    if (next) onSortChange?.(next);
  });
  const [sortColumn, sortDirection] = [givenSort?.column, givenSort?.direction];
  const sort = React.useMemo<TableSort | null>(
    () => (sortColumn !== undefined && sortDirection ? { column: sortColumn, direction: sortDirection } : null),
    [sortColumn, sortDirection],
  );

  const [state, setState] = useControlled(columnStateProp, defaultColumnState ?? asGiven, onColumnStateChange);
  const width = useElementWidth(scroller);
  const isBlocks = useIsBlocks(grid, width, narrow);
  const { order, hidden, sizes } = state;
  const nameColumn = nameColumnOf(columns);
  // Not from the sizes, or every row would be drawn again while people drag an edge.
  const shown = React.useMemo(
    () =>
      shownColumns(columns, { ...(order && { order }), ...(hidden && { hidden }) }).filter(
        (column) => !isBlocks || !column.hideInBlocks || column === nameColumn,
      ),
    [columns, order, hidden, isBlocks, nameColumn],
  );
  const hasBoxes = selectable !== false;
  const boxes = hasBoxes ? 1 : 0;
  const keepsTo = lastFrozen(columns, shown, state);
  const sized = sizeColumns(
    shown,
    { ...(sizes && { sizes }), ...(keepsTo !== undefined && { frozen: keepsTo }) },
    width === null ? null : width - boxes * boxColumn,
  );
  const frozen = sized.frozen === 0 ? 0 : sized.frozen + boxes;
  const allWidths = [...(hasBoxes ? [boxColumn] : []), ...sized.widths];
  const offsets = allWidths
    .slice(0, frozen + 1)
    .map((_, index) => allWidths.slice(0, index).reduce((sum, one) => sum + one, 0))
    .join(' ');
  useFrozenColumns(root, scroller, offsets);

  const [open, setOpen] = useControlled<IdSet>(openProp, defaultOpen, onOpenChange);
  const [openGroups, setOpenGroups] = useControlled<IdSet>(
    groups?.open,
    groups?.defaultOpen ?? everything,
    groups?.onOpenChange,
  );
  const groupOf = groups?.of;
  const hasDetail = renderDetail !== undefined;
  const sortBy = sortRows && sort ? columns.find(({ id }) => id === sort.column)?.sortBy : undefined;
  const lines = React.useMemo(
    () =>
      makeLines<Row>({
        rows,
        getKey: getRowId,
        groupOf,
        getChildren,
        canOpen,
        sort: sort && sortBy ? (same) => sortedBy(same, sortBy, sort.direction, locale) : undefined,
        hasDetail: hasDetail ? () => true : undefined,
        open,
        openGroups,
      }),
    [rows, getRowId, groupOf, getChildren, canOpen, sort, sortBy, locale, hasDetail, open, openGroups],
  );
  const isTree = groups !== undefined || getChildren !== undefined || hasDetail;
  const canChoose = (row: Row): boolean => (typeof selectable === 'function' ? selectable(row) : selectable);
  const [selection, setSelection] = useControlled<IdSet>(selectionProp, defaultSelection, onSelectionChange);
  const choosable = React.useMemo(
    () =>
      selectable === false
        ? []
        : lines.flatMap((line) =>
            line.kind === 'row' && (selectable === true || selectable(line.row)) ? [line.key] : [],
          ),
    [lines, selectable],
  );
  const choice = useChoice(selection, setSelection, choosable);

  const editing = useEdit(columns, getRowId, onCellEdit);
  const keyAt = React.useCallback((index: number): string => lines[index]?.key ?? '', [lines]);
  const nameOf = nameColumn?.sortBy;
  const toggleOpen = (key: string): void => setOpen(withIds(open, [key], !hasId(open, key)));
  const toggleGroup = (group: string): void => setOpenGroups(withIds(openGroups, [group], !hasId(openGroups, group)));

  const onKey = (event: React.KeyboardEvent<HTMLElement>, { index, cell }: LinePlace): boolean => {
    const line = lines[index];
    if (!line) return false;
    const { key } = event;
    const isJump = event.ctrlKey || event.metaKey;
    if (hasBoxes && isJump && key.toLowerCase() === 'a') {
      if (choice.share !== 'all') choice.chooseShown();
      return true;
    }
    if (hasBoxes && key === 'Escape' && (selection.ids.size > 0 || selection.mode === 'exclude')) {
      event.stopPropagation();
      choice.clear();
      return true;
    }
    // In a `QuickLook` the space bar alone opens the preview, and with Ctrl it still chooses.
    if (isJump && !(hasBoxes && key === ' ')) return false;
    const opens = direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const closes = direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    if (line.kind === 'detail') return false;
    const canOpenLine = line.kind === 'group' || line.canOpen;
    const toggle = (): void => (line.kind === 'group' ? toggleGroup(line.group) : toggleOpen(line.key));
    if (cell === null || line.kind === 'group') {
      if (key === opens && canOpenLine && !line.isOpen) {
        toggle();
        return true;
      }
      if (key === closes && canOpenLine && line.isOpen) {
        toggle();
        return true;
      }
      if (key === closes && line.kind === 'row' && line.parent !== undefined) {
        const parent = lines.findLastIndex((one, place) => place < index && one.key === line.parent);
        if (parent !== -1) moveTo(parent, null);
        return true;
      }
    }
    if (line.kind === 'group') {
      if (key !== 'Enter' && key !== ' ') return false;
      toggle();
      return true;
    }
    if (key === ' ') {
      if (hasBoxes && canChoose(line.row)) choice.choose(line.key, event.shiftKey ? 'range' : 'toggle');
      // The page must not scroll either way.
      return true;
    }
    if (key !== 'Enter' && key !== 'F2') return false;
    const column = cell === null ? undefined : shown[cell - boxes];
    const isEdited = editing.edit?.key === line.key && editing.edit.column === column?.id;
    if (column?.edit && !isEdited) {
      editing.start(line.row, column);
      return true;
    }
    if (cell !== null) {
      const control = event.currentTarget
        .querySelector(`[data-index="${index}"] > [aria-colindex="${cell + 1}"]`)
        ?.querySelector<HTMLElement>(`a[href], [role="checkbox"], ${cellFields}`);
      if (control) {
        control.focus();
        return true;
      }
    }
    const link = event.currentTarget.querySelector<HTMLElement>(
      `[data-index="${index}"] > [data-row-header] [data-slot="table-link"]`,
    );
    if (link) link.click();
    else if (line.canOpen) toggleOpen(line.key);
    return true;
  };

  const { place, moveTo, register, handlers } = useLineFocus({
    count: lines.length,
    keyAt,
    defaultActiveId,
    onActiveIdChange,
    cells: shown.length + boxes,
    direction,
    scroller,
    startsAt: hasBoxes ? firstChosen(selection, lines.length, keyAt) : undefined,
    thingAt: (index) => {
      const line = lines[index];
      return line?.kind === 'row' ? line.row : undefined;
    },
    textAt: nameOf
      ? (index) => {
          const line = lines[index];
          return line?.kind === 'row' ? String(nameOf(line.row) ?? '') : undefined;
        }
      : undefined,
    choosesAt: ({ index, cell }) => hasBoxes && cell === 0 && lines[index]?.kind === 'row',
    onKey,
    onMove: (index, { extend }) => {
      const line = lines[index];
      if (!hasBoxes || line?.kind !== 'row') return;
      if (extend) choice.choose(line.key, 'range', keyAt(place.index));
      else choice.startAt(line.key);
    },
  });

  const tokens = useResolvedTokens(['row', 'row-xs', 'row-sm', 'row-md', 'row-lg', 'row-xl']);
  const rowSize = tokens?.[rowHeight ? (`row-${rowHeight}` as const) : 'row'] ?? 32;
  const { parts, measure, isVirtual } = useVirtualLines({
    count: lines.length,
    keyAt,
    scroller,
    // A block has its name and a line for each value.
    estimate: isBlocks ? rowSize + 24 * Math.max(1, shown.length - 1) : rowSize,
    includeMargins: isBlocks,
    keep: [place.index],
  });

  const lastShown = parts
    .flatMap((part) => (part.kind === 'lines' ? part.indexes : []))
    .findLast((index) => index !== place.index);
  const isNearEnd = (lastShown ?? 0) >= lines.length - nearEnd;
  useAskMore({
    wanted: more === 'ready' && isNearEnd && lines.length > 0 && !loading,
    count: lines.length,
    lastKey: keyAt(lines.length - 1),
    onMore,
  });

  // The rows get one object that stays the same, and it always does what the last render says.
  const latest = {
    toggleOpen,
    toggleGroup,
    toggleChosen: (key: string, extend: boolean) => choice.choose(key, extend ? 'range' : 'toggle'),
    press: (row: Row, event: React.MouseEvent) => onRowPress?.(row, event),
    save: editing.save,
    cancelEdit: editing.cancelEdit,
    keepDraft: editing.keepDraft,
    lastDraft: editing.lastDraft,
  };
  const latestRef = React.useRef(latest);
  React.useLayoutEffect(() => {
    latestRef.current = latest;
  });
  const actions = React.useMemo<RowActions<Row>>(
    () => ({
      register,
      measure,
      toggleOpen: (...given) => latestRef.current.toggleOpen(...given),
      toggleGroup: (...given) => latestRef.current.toggleGroup(...given),
      toggleChosen: (...given) => latestRef.current.toggleChosen(...given),
      press: (...given) => latestRef.current.press(...given),
      save: (...given) => latestRef.current.save(...given),
      cancelEdit: () => latestRef.current.cancelEdit(),
      keepDraft: (...given) => latestRef.current.keepDraft(...given),
      lastDraft: () => latestRef.current.lastDraft(),
    }),
    [register, measure],
  );

  const headKeys = useOneTabStop(head, direction);
  const allIds = orderColumns(columns, order).map(({ id }) => id);
  const moved = useMoved();
  const reorder = (id: string, next: readonly string[]): void => {
    if (next.every((one, index) => one === allIds[index])) return;
    setState({ ...state, order: next });
    const ids = next.filter((one) => shown.some((column) => column.id === one));
    moved.say(columns.find((column) => column.id === id)?.header ?? id, ids.indexOf(id) + 1, ids.length);
  };
  const dragging = useDragLines({
    root: head,
    orientation: 'horizontal',
    direction,
    onDrop: (id: string, to: DropPlace) => reorder(id, moveBeside(allIds, id, to)),
  });
  /** The menu that people pressed goes away with its column. */
  const hiddenAt = React.useRef<number | null>(null);
  React.useLayoutEffect(() => {
    const index = hiddenAt.current;
    hiddenAt.current = null;
    if (index === null || !head) return;
    const menus = head.querySelectorAll<HTMLElement>('[data-slot="data-table-menu"]');
    menus[Math.min(index, menus.length - 1)]?.focus();
  });
  const columnActions: ColumnActions = {
    sort: setSort,
    resize: (id, size) => {
      const next = { ...sizes };
      if (size === null) delete next[id];
      else next[id] = size;
      setState({ ...state, sizes: next });
    },
    move: (id, step) => reorder(id, moveColumn(allIds, id, step, hidden)),
    hide: (id) => {
      hiddenAt.current = shown.findIndex((column) => column.id === id);
      setState({ ...state, hidden: [...(hidden ?? []), id] });
    },
    freeze: (id) => setState({ ...state, frozen: id }),
  };

  const [menu, setMenu] = React.useState<{ key: string; open: boolean }>();
  /** Runs before the menu opens, also for a finger: then there is no event of the other button. */
  const aim = (event: React.MouseEvent<HTMLElement> | React.TouchEvent<HTMLElement>): void => {
    const { target, currentTarget } = event;
    if (!(target instanceof Element) || !currentTarget.contains(target)) return;
    const index = target.closest('[data-slot="table-row"]')?.getAttribute('data-index');
    const line = index === null || index === undefined ? undefined : lines[Number(index)];
    if (line?.kind === 'row') setMenu({ key: line.key, open: false });
    else event.stopPropagation();
  };
  const menuLine = menu && lines.find((line) => line.kind === 'row' && line.key === menu.key);

  const span = shown.length + boxes;
  const drawLine = (line: Line<Row>, index: number): React.ReactElement => {
    const isActive = place.index === index;
    if (line.kind === 'group') {
      return (
        <GroupRow
          key={line.key}
          line={line}
          index={index}
          span={span}
          label={groups?.label?.(line.group, line.rows) ?? line.group}
          isActive={isActive}
          actions={actions}
        />
      );
    }
    if (line.kind === 'detail') {
      return (
        <DetailRow key={line.key} line={line} index={index} span={span} isActive={isActive} actions={actions}>
          {renderDetail?.(line.row)}
        </DetailRow>
      );
    }
    const status = rowStatus?.(line.row);
    const canBeChosen = hasBoxes && canChoose(line.row);
    return (
      <MemoDataTableRow
        key={line.key}
        line={line}
        index={index}
        columns={shown}
        frozen={frozen}
        isTree={isTree}
        hasBoxes={hasBoxes}
        selectId={selectId}
        canChoose={canBeChosen}
        // "All" is not about a row that nobody can choose.
        isChosen={canBeChosen && hasId(selection, line.key)}
        isCurrent={line.key === current}
        isMenuOpen={menu?.open === true && menu.key === line.key}
        activeCell={isActive ? place.cell : undefined}
        edit={editing.edit?.key === line.key ? editing.edit : undefined}
        sort={sort}
        href={rowHref?.(line.row)}
        pressable={onRowPress !== undefined || rowHref !== undefined}
        tone={status?.tone}
        struck={status?.struck}
        actions={actions}
      />
    );
  };

  const otherRows = (
    <>
      {lines.length === 0 && loading
        ? loadingRows.map((row) => (
            <tr key={row} role="row" data-slot="table-row" data-tone="neutral" aria-hidden="true">
              {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- Nothing is there yet. */}
              {hasBoxes ? <td role="gridcell" data-slot="table-cell" /> : null}
              {shown.map((column) => (
                <td
                  key={column.id}
                  role="gridcell"
                  data-slot="table-cell"
                  data-align={column.align ?? 'start'}
                  data-row-header={column === nameColumn ? '' : undefined}
                  data-label={column === nameColumn || column.headerHidden ? undefined : column.header}
                >
                  <Skeleton width={column === nameColumn ? 'lg' : 'md'} />
                </td>
              ))}
            </tr>
          ))
        : null}
      {lines.length === 0 && !loading ? (
        <tr role="row">
          <td role="gridcell" colSpan={span} data-slot="table-empty">
            {empty ?? <EmptyState size="sm" title={strings.noRows} />}
          </td>
        </tr>
      ) : null}
      {more && lines.length > 0 ? (
        <tr role="row">
          <td
            role="gridcell"
            colSpan={span}
            data-slot="data-table-more"
            data-loading={more === 'loading' ? '' : undefined}
          >
            <MoreButton state={more} onMore={onMore} onFocusLost={() => moveTo(lines.length - 1)} />
          </td>
        </tr>
      ) : null}
    </>
  );
  const slot = isVirtual ? undefined : 'table-body';
  const body = (
    <>
      {parts.map((part) =>
        part.kind === 'space' ? (
          <tbody key={part.id} role="presentation" aria-hidden="true">
            <tr data-slot="data-table-space" style={{ height: part.size }}>
              {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- It is room, and no cell. */}
              <td colSpan={span} />
            </tr>
          </tbody>
        ) : (
          <tbody key={part.id} role="rowgroup" data-slot={slot}>
            {part.indexes.map((index) => (lines[index] ? drawLine(lines[index], index) : null))}
          </tbody>
        ),
      )}
      {more || lines.length === 0 ? (
        <tbody role="rowgroup" data-slot={slot}>
          {otherRows}
        </tbody>
      ) : null}
    </>
  );
  /** A press with Ctrl or Command chooses, also on the name, as in a `List`. Only a link keeps what a browser does with it. */
  const chooseRow = (event: React.MouseEvent<HTMLElement>): void => {
    if (!(event.ctrlKey || event.metaKey) || !(event.target instanceof Element)) return;
    const name = event.target.closest('button[data-slot="table-link"]')?.closest('[data-slot="table-row"]');
    // In what a row shows below itself there can be another table.
    const element = name?.closest('table') === event.currentTarget ? name : pressedRow(event);
    const line = lines[Number(element?.getAttribute('data-index') ?? -1)];
    if (line?.kind !== 'row' || rowHref?.(line.row) !== undefined || !canChoose(line.row)) return;
    event.stopPropagation();
    choice.choose(line.key, event.shiftKey ? 'range' : 'toggle');
  };
  /** A press beside the name is a press on the name. */
  const pressRow = (event: React.MouseEvent<HTMLElement>): void => {
    // A press on a cell that people can change is the first half of a double press.
    if (event.target instanceof Element && event.target.closest('[data-editable]')) return;
    const element = pressedRow(event);
    const link = element?.querySelector<HTMLElement>('[data-slot="table-link"]');
    const line = lines[Number(element?.getAttribute('data-index') ?? -1)];
    if (!link || line?.kind !== 'row') return;
    const { ctrlKey, metaKey, shiftKey, altKey } = event;
    if (link instanceof HTMLAnchorElement && (ctrlKey || metaKey || shiftKey || event.type === 'auxclick')) {
      // As in a `Table`: Firefox only opens a tab for a click of a person, and not for the one below.
      if (event.type === 'click') onRowPress?.(line.row, event);
      if (!event.defaultPrevented) window.open(link.href, '_blank', 'noopener');
      return;
    }
    link.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey, metaKey, shiftKey, altKey }),
    );
  };
  // On the table and not on its body, because that is in parts. All of them look for the row themselves.
  const rowProps: React.ComponentProps<'table'> = {
    onClickCapture: hasBoxes ? chooseRow : undefined,
    onClick: rowHref || onRowPress ? pressRow : undefined,
    onMouseDown: rowHref ? (event) => event.button === 1 && pressedRow(event) && event.preventDefault() : undefined,
    onAuxClick: rowHref ? (event) => event.button === 1 && pressRow(event) : undefined,
    onDoubleClick: (event) => {
      const { target } = event;
      // In the field this chooses a word.
      if (!(target instanceof Element) || target.closest('[data-slot="data-table-editor"]')) return;
      const cell = target.closest('[data-editable]');
      const line = lines[Number(cell?.parentElement?.getAttribute('data-index') ?? -1)];
      const column = shown[Number(cell?.getAttribute('aria-colindex') ?? 0) - 1 - boxes];
      if (line?.kind === 'row' && column?.edit) editing.start(line.row, column);
    },
  };
  const withMenu = (table: React.ReactElement<React.ComponentProps<'table'>>): React.ReactElement =>
    rowMenu ? (
      <ContextMenu
        render={React.cloneElement(table, { onContextMenuCapture: aim, onTouchStartCapture: aim })}
        items={menuLine?.kind === 'row' ? rowMenu(menuLine.row) : null}
        onOpenChange={(isOpen) => setMenu((before) => before && { ...before, open: isOpen })}
      />
    ) : (
      table
    );
  const hasAll = total === undefined ? more === undefined : total === rows.length;
  const sortable = shown.filter((column) => column.sortBy);
  const hasFooter = shown.some(({ footer }) => footer) && lines.length > 0;

  // On the box around the table nobody would hear it.
  const [around, said]: Record<string, unknown>[] = [{}, {}];
  for (const [name, value] of Object.entries(props)) (name.startsWith('aria-') ? said : around)![name] = value;

  return (
    <div
      {...mergeProps<'div'>(handlers, around)}
      ref={setRoot}
      data-slot="data-table"
      data-lines={linesLook}
      data-fill={fills ? '' : undefined}
      data-loading={loading ? '' : undefined}
      data-empty={lines.length === 0 && !loading ? '' : undefined}
    >
      <SelectionStatus
        selection={hasBoxes ? selection : nothing}
        total={total ?? choosable.length}
        isInView={choice.share === 'all'}
        loading={loading}
      />
      {moved.region}
      {hasBoxes ? (
        <span id={selectId} hidden>
          {strings.selectRow}
        </span>
      ) : null}
      <div
        ref={setScroller}
        // Gets the focus when the last row goes away.
        tabIndex={-1}
        data-slot="table"
        data-narrow={narrow}
        data-row-height={rowHeight}
        data-fill={fills ? '' : undefined}
        data-sticky=""
        data-wide=""
        data-loading={loading ? '' : undefined}
      >
        {withMenu(
          <table
            {...rowProps}
            ref={setGrid}
            role={isTree ? 'treegrid' : 'grid'}
            data-slot="table-grid"
            aria-label={label}
            {...said}
            aria-busy={loading || undefined}
            // Groups and details are rows too. Nobody knows how many the rest will have, and without a total not even how many
            // rows there are: -1 says so.
            aria-rowcount={hasAll ? lines.length + 1 : isTree || total === undefined ? -1 : total + 1}
            aria-colcount={span}
            aria-multiselectable={hasBoxes || undefined}
          >
            <colgroup>
              {hasBoxes ? <col width={boxColumn} /> : null}
              {shown.map(({ id }, index) => (
                <col key={id} width={sized.widths[index]} />
              ))}
            </colgroup>
            <thead ref={setHead} role="rowgroup" data-slot="table-head" {...headKeys}>
              <tr role="row" aria-rowindex={1}>
                {hasBoxes ? (
                  <th
                    role="columnheader"
                    scope="col"
                    aria-colindex={1}
                    data-slot="table-head-cell"
                    {...frozenProps(0, frozen, hydrated)}
                  >
                    <span data-slot="data-table-select">
                      <Checkbox
                        size="sm"
                        aria-label={strings.selectAll}
                        checked={choice.share === 'all'}
                        indeterminate={choice.share === 'some'}
                        onCheckedChange={choice.chooseShown}
                      />
                    </span>
                  </th>
                ) : null}
                {shown.map((column, index) => (
                  <ColumnHead
                    key={column.id}
                    column={column}
                    cell={cellPlace(index, hasBoxes) - 1}
                    frozen={frozen}
                    width={sized.widths[index]!}
                    isFirst={index === 0}
                    isLast={index === shown.length - 1}
                    isName={column === nameColumn}
                    orders={isBlocks ? (column === nameColumn ? sortable : null) : undefined}
                    sort={sort}
                    actions={columnActions}
                    dragging={isBlocks ? null : dragging}
                  />
                ))}
              </tr>
            </thead>
            {body}
            {hasFooter ? (
              <tfoot role="rowgroup" data-slot="table-foot">
                <tr role="row">
                  {hasBoxes ? (
                    <td role="gridcell" data-slot="table-cell" {...frozenProps(0, frozen, hydrated)} />
                  ) : null}
                  {shown.map((column, index) => (
                    <td
                      key={column.id}
                      role="gridcell"
                      aria-colindex={cellPlace(index, hasBoxes)}
                      data-slot="table-cell"
                      data-align={column.align ?? 'start'}
                      data-label={column.footer && !column.headerHidden ? column.header : undefined}
                      {...frozenProps(cellPlace(index, hasBoxes) - 1, frozen, hydrated)}
                    >
                      {column.footer?.(rows)}
                    </td>
                  ))}
                </tr>
              </tfoot>
            ) : null}
          </table>,
        )}
      </div>
    </div>
  );
}
