'use client';

/* oxlint-disable jsx-a11y/no-redundant-roles */

import * as React from 'react';
import { Divider } from '../core/divider';
import { fill } from '../core/locale';
import { dragProps, type DragLines } from '../core/use-drag-lines';
import { useHydrated } from '../core/use-hydrated';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';
import { Menu, MenuItem, MenuRadioGroup, MenuRadioItem, MenuSeparator } from '../menu/menu';
import type { TableSort } from '../table/table';
import { type DataTableColumn, defaultMinColumnSize, maxColumnSize } from './columns';
import { frozenProps } from './data-table-row';

/** What the menu of a column can do. */
export interface ColumnActions {
  sort: (sort: TableSort) => void;
  resize: (id: string, size: number | null) => void;
  move: (id: string, step: -1 | 1) => void;
  hide: (id: string) => void;
  freeze: (id: string | null) => void;
}

interface ColumnHeadProps<Row> {
  column: DataTableColumn<Row>;
  /** Of the cell, with the box of the rows before it. */
  cell: number;
  /** Of cells. */
  frozen: number;
  width: number;
  isFirst: boolean;
  isLast: boolean;
  isName: boolean;
  /**
   * On a phone, where the names of the columns are not above them: all that people can sort by, for the column with the name of
   * the row. `null` for the other columns there.
   */
  orders?: readonly Pick<DataTableColumn<Row>, 'header' | 'id'>[] | null;
  sort: TableSort | null;
  actions: ColumnActions;
  /** `null` where the columns do not stand beside each other. */
  dragging: DragLines | null;
}

const step = 32;

/** The head of one column: its name sorts, its menu does the rest, and its edge can be dragged. */
export function ColumnHead<Row>({
  column,
  cell,
  frozen,
  width,
  isFirst,
  isLast,
  isName,
  orders,
  sort,
  actions,
  dragging,
}: ColumnHeadProps<Row>): React.ReactElement {
  const { strings } = useDesign();
  const hydrated = useHydrated();
  const { id, header, minSize = defaultMinColumnSize } = column;
  const direction = sort?.column === id ? sort.direction : undefined;
  const canSort = column.sortBy !== undefined && orders === undefined;
  const cellRef = React.useRef<HTMLTableCellElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const wordsRef = React.useRef<HTMLSpanElement>(null);
  const isLastFrozen = cell === frozen - 1;
  const { addLine, makeDraggable, drag = null } = dragging ?? {};
  // By the name alone, because the edge has a drag of its own.
  React.useEffect(() => {
    const handle = canSort ? buttonRef.current : wordsRef.current;
    if (!cellRef.current || !addLine || !makeDraggable) return;
    const ends = [addLine(id, cellRef.current), makeDraggable(id, cellRef.current, handle)];
    return () => {
      for (const end of ends) end();
    };
  }, [id, canSort, addLine, makeDraggable]);
  const words = (
    <span ref={wordsRef} data-visually-hidden={column.headerHidden ? '' : undefined}>
      {header}
    </span>
  );
  return (
    <th
      ref={cellRef}
      role="columnheader"
      scope="col"
      aria-sort={direction}
      // The button in it says more than the name of this column.
      aria-label={orders ? header : undefined}
      aria-colindex={cell + 1}
      data-slot="table-head-cell"
      data-align={column.align ?? 'start'}
      data-sorted={direction}
      {...dragProps(drag, id)}
      {...frozenProps(cell, frozen, hydrated)}
    >
      {canSort ? (
        <button
          ref={buttonRef}
          type="button"
          data-slot="table-sort"
          onClick={() =>
            actions.sort({ column: id, direction: direction === 'ascending' ? 'descending' : 'ascending' })
          }
        >
          {words}
          <span data-slot="table-sort-icon">
            <Icon
              name={direction === undefined ? 'sort' : direction === 'ascending' ? 'sortAscending' : 'sortDescending'}
            />
          </span>
        </button>
      ) : orders && orders.length > 0 ? (
        <OrderMenu orders={orders} sort={sort} onSort={actions.sort} />
      ) : (
        words
      )}
      <Menu
        align="end"
        trigger={
          <button type="button" data-slot="data-table-menu" aria-label={fill(strings.columnOptions, { name: header })}>
            <Icon name="more" />
          </button>
        }
      >
        {canSort ? (
          <>
            <MenuItem onClick={() => actions.sort({ column: id, direction: 'ascending' })}>{strings.sortUp}</MenuItem>
            <MenuItem onClick={() => actions.sort({ column: id, direction: 'descending' })}>
              {strings.sortDown}
            </MenuItem>
            <MenuSeparator />
          </>
        ) : null}
        <MenuItem disabled={isFirst} onClick={() => actions.move(id, -1)}>
          {strings.moveStart}
        </MenuItem>
        <MenuItem disabled={isLast} onClick={() => actions.move(id, 1)}>
          {strings.moveEnd}
        </MenuItem>
        <MenuItem
          disabled={width >= maxColumnSize}
          onClick={() => actions.resize(id, Math.min(maxColumnSize, width + step))}
        >
          {strings.columnLarger}
        </MenuItem>
        <MenuItem disabled={width <= minSize} onClick={() => actions.resize(id, Math.max(minSize, width - step))}>
          {strings.columnSmaller}
        </MenuItem>
        <MenuSeparator />
        <MenuItem onClick={() => actions.freeze(isLastFrozen ? null : id)}>
          {isLastFrozen ? strings.releaseColumn : strings.freezeColumn}
        </MenuItem>
        <MenuItem disabled={isName} onClick={() => actions.hide(id)}>
          {strings.hideColumn}
        </MenuItem>
      </Menu>
      {/* The menu does the same for the keyboard. */}
      <Divider
        slot="data-table-resizer"
        label={header}
        side="start"
        size={width}
        range={[minSize, maxColumnSize]}
        onResize={(size) => actions.resize(id, size)}
        focusable={false}
      />
    </th>
  );
}

/** One button for all columns: their names take two lines of a phone, and the rows would begin below the middle of it. */
function OrderMenu({
  orders,
  sort,
  onSort,
}: {
  orders: readonly Pick<DataTableColumn<never>, 'header' | 'id'>[];
  sort: TableSort | null;
  onSort: (sort: TableSort) => void;
}): React.ReactElement {
  const { strings } = useDesign();
  const own = orders.find(({ id }) => id === sort?.column);
  const direction = own ? sort!.direction : 'ascending';
  return (
    <Menu
      trigger={
        <button type="button" data-slot="table-sort">
          <span>{own ? `${strings.displayOrder}: ${own.header}` : strings.displayOrder}</span>
          <span data-slot="table-sort-icon">
            <Icon name={own ? (direction === 'ascending' ? 'sortAscending' : 'sortDescending') : 'sort'} />
          </span>
        </button>
      }
    >
      <MenuRadioGroup
        label={strings.displayOrder}
        value={own?.id ?? ''}
        onValueChange={(column) => onSort({ column, direction: 'ascending' })}
      >
        {orders.map(({ id, header }) => (
          <MenuRadioItem key={id} value={id}>
            {header}
          </MenuRadioItem>
        ))}
      </MenuRadioGroup>
      {own ? (
        <>
          <MenuSeparator />
          <MenuItem onClick={() => onSort({ column: own.id, direction: 'ascending' })}>{strings.sortUp}</MenuItem>
          <MenuItem onClick={() => onSort({ column: own.id, direction: 'descending' })}>{strings.sortDown}</MenuItem>
        </>
      ) : null}
    </Menu>
  );
}
