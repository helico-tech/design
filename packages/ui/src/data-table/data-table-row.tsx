'use client';

// The roles look as if they say nothing new. On a phone the rows are blocks, and for a browser a block is no row any more.
/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role */

import * as React from 'react';
import { Checkbox } from '../checkbox/checkbox';
import type { RowLine } from '../core/lines';
import type { StatusProps } from '../core/status';
import { useHydrated } from '../core/use-hydrated';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';
import type { TableSort } from '../table/table';
import { CellEditor } from './cell-editor';
import { type DataTableColumn, nameColumnOf } from './columns';

/** What a row can ask for. One object that stays the same, or a choice would draw every row again. */
export interface RowActions<Row> {
  register: (key: string, element: HTMLElement | null) => void;
  measure: (element: HTMLElement | null) => void;
  toggleOpen: (key: string) => void;
  toggleGroup: (group: string) => void;
  /** Of the box: `extend` is with Shift. */
  toggleChosen: (key: string, extend: boolean) => void;
  press: (row: Row, event: React.MouseEvent) => void;
  save: (row: Row, column: string, value: string) => void;
  cancelEdit: () => void;
  /** What people type now. Not in the state of the table, or each letter would draw it again. */
  keepDraft: (value: string) => void;
  /** `null` when they did not type yet. */
  lastDraft: () => string | null;
}

/** A cell that people change now, or whose value was not saved. */
export interface OpenEdit {
  key: string;
  column: string;
  value: string;
  problem: string | undefined;
  isSaving: boolean;
}

/** `aria-colindex` starts at 1, and so does the box of a row when there is one. */
export const cellPlace = (column: number, hasBoxes: boolean): number => column + (hasBoxes ? 2 : 1);

/** Gives the element to the keys and to who measures it, for as long as the line is in the page. */
export function useLineElement(
  key: string,
  { register, measure }: Pick<RowActions<never>, 'measure' | 'register'>,
): React.RefObject<HTMLTableRowElement | null> {
  const ref = React.useRef<HTMLTableRowElement>(null);
  React.useLayoutEffect(() => {
    register(key, ref.current);
    measure(ref.current);
    return () => register(key, null);
  }, [key, register, measure]);
  return ref;
}

/** Cells that stay in view stand at the sum of the columns before them, which the table keeps up to date. */
export function frozenProps(
  index: number,
  frozen: number,
  hydrated: boolean,
): { 'data-frozen'?: 'edge' | 'inner'; style?: React.CSSProperties } {
  if (index >= frozen) return {};
  return {
    'data-frozen': index === frozen - 1 ? 'edge' : 'inner',
    // Not in the HTML of a server: a strict content policy blocks it there, and React does not repair that.
    ...(hydrated ? { style: { insetInlineStart: `var(--ui-frozen-${index})` } } : {}),
  };
}

export interface DataTableRowProps<Row> {
  line: RowLine<Row>;
  index: number;
  columns: readonly DataTableColumn<Row>[];
  /** Of cells, with the box. */
  frozen: number;
  isTree: boolean;
  hasBoxes: boolean;
  /** Of the word "Select", which is in the page once. */
  selectId: string;
  canChoose: boolean;
  isChosen: boolean;
  isCurrent: boolean;
  isMenuOpen: boolean;
  /** `undefined`: the keys are elsewhere. `null`: on the row. */
  activeCell: number | null | undefined;
  edit: OpenEdit | undefined;
  sort: TableSort | null;
  href: string | undefined;
  pressable: boolean;
  tone: StatusProps['tone'];
  struck: string | undefined;
  actions: RowActions<Row>;
}

function DataTableRow<Row>({
  line: { key, row, depth, level, canOpen, isOpen, place, setSize },
  index,
  columns,
  frozen,
  isTree,
  hasBoxes,
  selectId,
  canChoose,
  isChosen,
  isCurrent,
  isMenuOpen,
  activeCell,
  edit,
  sort,
  href,
  pressable,
  tone = 'neutral',
  struck,
  actions,
}: DataTableRowProps<Row>): React.ReactElement {
  const { strings } = useDesign();
  const hydrated = useHydrated();
  const ref = useLineElement(key, actions);
  const id = React.useId();
  const extend = React.useRef(false);
  const nameColumn = nameColumnOf(columns);
  const cellProps = (cell: number): React.TdHTMLAttributes<HTMLTableCellElement> => ({
    'aria-colindex': cell + 1,
    ...(activeCell === cell ? { tabIndex: 0 } : {}),
    ...frozenProps(cell, frozen, hydrated),
  });
  const nameOf = (column: DataTableColumn<Row>): React.ReactNode => {
    let name = column.cell(row);
    if (struck) {
      name = (
        <>
          <s>{name}</s> <span data-visually-hidden="">{struck}</span>
        </>
      );
    }
    const press = (event: React.MouseEvent): void => actions.press(row, event);
    if (href !== undefined) {
      name = (
        <a id={`${id}-name`} href={href} onClick={press} data-slot="table-link">
          {name}
        </a>
      );
    } else if (pressable) {
      name = (
        <button id={`${id}-name`} type="button" onClick={press} data-slot="table-link">
          {name}
        </button>
      );
    } else name = <span id={`${id}-name`}>{name}</span>;
    if (!isTree) return name;
    return (
      <>
        {Array.from({ length: depth }, (_, step) => (
          <span key={step} data-slot="data-table-indent" aria-hidden="true" />
        ))}
        {canOpen ? (
          <button
            type="button"
            id={`${id}-toggle`}
            aria-label={strings.expand}
            aria-labelledby={`${id}-toggle ${id}-name`}
            aria-expanded={isOpen}
            data-slot="data-table-toggle"
            data-open={isOpen ? '' : undefined}
            onClick={() => actions.toggleOpen(key)}
          >
            <Icon name="disclosure" />
          </button>
        ) : (
          <span data-slot="data-table-indent" aria-hidden="true" />
        )}
        {name}
      </>
    );
  };
  return (
    <tr
      ref={ref}
      role="row"
      tabIndex={activeCell === null ? 0 : -1}
      aria-rowindex={index + 2}
      aria-selected={canChoose ? isChosen : undefined}
      aria-current={isCurrent || undefined}
      {...(isTree ? { 'aria-level': level, 'aria-posinset': place, 'aria-setsize': setSize } : undefined)}
      aria-expanded={isTree && canOpen ? isOpen : undefined}
      data-slot="table-row"
      data-index={index}
      data-tone={tone}
      data-pressable={pressable ? '' : undefined}
      data-selected={isChosen ? '' : undefined}
      data-current={isCurrent ? '' : undefined}
      data-popup-open={isMenuOpen ? '' : undefined}
      data-struck={struck ? '' : undefined}
    >
      {hasBoxes ? (
        <td role="gridcell" data-slot="table-cell" {...cellProps(0)}>
          <span data-slot="data-table-select">
            {canChoose ? (
              <Checkbox
                size="sm"
                aria-labelledby={`${selectId} ${id}-name`}
                checked={isChosen}
                // A press with Shift would also mark the text between two rows.
                onMouseDown={(event) => event.shiftKey && event.preventDefault()}
                // Before the change, which does not know the keys.
                onClickCapture={(event) => {
                  extend.current = event.shiftKey;
                }}
                onCheckedChange={() => actions.toggleChosen(key, extend.current)}
              />
            ) : null}
          </span>
        </td>
      ) : null}
      {columns.map((column, order) => {
        const cell = cellPlace(order, hasBoxes) - 1;
        const isName = column === nameColumn;
        const shared = {
          // A press on a cell that can be changed goes to that cell, and then Enter changes it.
          ...(column.edit ? { tabIndex: -1 } : {}),
          ...cellProps(cell),
          'data-slot': 'table-cell',
          'data-align': column.align ?? 'start',
          'data-sorted': sort?.column === column.id ? sort.direction : undefined,
          'data-editable': column.edit ? '' : undefined,
        };
        const ownEdit = edit?.column === column.id ? edit : undefined;
        const content =
          ownEdit && column.edit ? (
            <CellEditor
              edit={ownEdit}
              row={row}
              column={column}
              draft={actions}
              onSave={(value) => actions.save(row, column.id, value)}
              onCancel={actions.cancelEdit}
            />
          ) : isName ? (
            nameOf(column)
          ) : (
            column.cell(row)
          );
        return isName ? (
          <th key={column.id} role="rowheader" scope="row" data-row-header="" {...shared}>
            {content}
          </th>
        ) : (
          <td
            key={column.id}
            role="gridcell"
            data-label={column.headerHidden ? undefined : column.header}
            data-aside={column.aside ? '' : undefined}
            {...shared}
          >
            {content}
          </td>
        );
      })}
    </tr>
  );
}

/** Scrolling draws the rows that come, and a choice the rows that change. */
export const MemoDataTableRow = React.memo(DataTableRow) as typeof DataTableRow;
