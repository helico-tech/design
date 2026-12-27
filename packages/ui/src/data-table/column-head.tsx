'use client';

/* oxlint-disable jsx-a11y/no-redundant-roles */

import * as React from 'react';
import { Divider } from '../core/divider';
import { fill } from '../core/locale';
import { useHydrated } from '../core/use-hydrated';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';
import { Menu, MenuItem, MenuSeparator } from '../menu/menu';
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
  sort: TableSort | null;
  actions: ColumnActions;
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
  sort,
  actions,
}: ColumnHeadProps<Row>): React.ReactElement {
  const { strings } = useDesign();
  const hydrated = useHydrated();
  const { id, header, minSize = defaultMinColumnSize } = column;
  const direction = sort?.column === id ? sort.direction : undefined;
  const words = column.headerHidden ? <span data-visually-hidden="">{header}</span> : header;
  const isLastFrozen = cell === frozen - 1;
  return (
    <th
      role="columnheader"
      scope="col"
      aria-sort={direction}
      aria-colindex={cell + 1}
      data-slot="table-head-cell"
      data-align={column.align ?? 'start'}
      data-sorted={direction}
      {...frozenProps(cell, frozen, hydrated)}
    >
      {column.sortBy ? (
        <button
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
        {column.sortBy ? (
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
        <MenuItem onClick={() => actions.resize(id, width + step)}>{strings.columnLarger}</MenuItem>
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
