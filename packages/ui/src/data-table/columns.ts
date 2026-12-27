import type * as React from 'react';
import type { TableColumn } from '../table/table';

/** What a field for one cell gets. It calls one of the two when people are done. */
export interface CellFieldProps<Row> {
  row: Row;
  /** What people typed before, when it was not saved. */
  value: string;
  /** The name of the column, for `aria-label`. */
  label: string;
  /** Why the last value was not saved. */
  problem: string | undefined;
  save: (value: string) => void;
  cancel: () => void;
}

export interface ColumnEdit<Row> {
  /** The text in the field at the start. */
  value: (row: Row) => string;
  /** Says what is wrong with it before anything is saved. */
  check?: (value: string, row: Row) => string | undefined;
  /** For another field than a line of text, such as a `Select`. */
  field?: (props: CellFieldProps<Row>) => React.ReactNode;
}

/** As in a `Table`, and with a size of its own: nothing in a cell can make a column wider. */
export interface DataTableColumn<Row> extends Omit<TableColumn<Row>, 'hideBelow' | 'width'> {
  /** In pixels. People can change it. */
  size?: number;
  minSize?: number;
  /** Takes the room that is left. The column with the name of the row, unless another says so. */
  grow?: boolean;
  /** Leaves the column out when the rows are blocks, as on a phone. For facts that people also find in the row that opens. */
  hideInBlocks?: boolean;
  edit?: ColumnEdit<Row>;
}

/** What people did to the columns. Plain data, so an app can keep it. Everything that is not in it is as in `columns`. */
export interface ColumnState {
  /** Ids from start to end. A column that is not in it stands behind the one before it in `columns`. */
  order?: readonly string[];
  hidden?: readonly string[];
  /** Up to this column they stay in view when people scroll sideways. `null`: none. Without it: the name of the row. */
  frozen?: string | null;
  /** In pixels. */
  sizes?: Readonly<Record<string, number>>;
}

export const defaultColumnSize = 160;
export const defaultMinColumnSize = 64;
export const maxColumnSize = 960;

/** The part of a column that says where it stands. */
export interface ColumnPlace {
  id: string;
  rowHeader?: boolean;
  size?: number;
  minSize?: number;
  grow?: boolean;
}

export const nameColumnOf = <Column extends ColumnPlace>(columns: readonly Column[]): Column | undefined =>
  columns.find(({ rowHeader }) => rowHeader) ?? columns[0];

/** All columns in the order of the user. Unknown ids are left out: an app can have lost a column since. */
export function orderColumns<Column extends ColumnPlace>(
  columns: readonly Column[],
  order: readonly string[] = [],
): readonly Column[] {
  if (order.length === 0) return columns;
  const byId = new Map(columns.map((column) => [column.id, column]));
  const ordered = [...new Set(order)].flatMap((id) => byId.get(id) ?? []);
  const known = new Set(ordered);
  for (const [index, column] of columns.entries()) {
    if (known.has(column)) continue;
    const before = columns[index - 1];
    ordered.splice(before ? ordered.indexOf(before) + 1 : 0, 0, column);
    known.add(column);
  }
  return ordered;
}

/** The columns that show, in their order. The one with the name of the row always shows. */
export function shownColumns<Column extends ColumnPlace>(
  columns: readonly Column[],
  { order, hidden = [] }: ColumnState,
): readonly Column[] {
  const name = nameColumnOf(columns);
  return orderColumns(columns, order).filter((column) => column === name || !hidden.includes(column.id));
}

/**
 * The last column that stays in view, of those that show. A hidden one gives its place to the one before it, or hiding it would
 * also set the name of the row free. One that the app does not have any more says nothing.
 */
export function lastFrozen<Column extends ColumnPlace>(
  columns: readonly Column[],
  shown: readonly Column[],
  { order, frozen }: ColumnState,
): string | null | undefined {
  if (frozen === undefined || frozen === null || shown.some(({ id }) => id === frozen)) return frozen;
  const ids = orderColumns(columns, order).map(({ id }) => id);
  const place = ids.indexOf(frozen);
  return place === -1 ? undefined : (shown.findLast(({ id }) => ids.indexOf(id) < place)?.id ?? null);
}

export interface ColumnSizes {
  /** In pixels, in the order of the columns. */
  widths: readonly number[];
  /** How many from the start stay in view. */
  frozen: number;
}

/**
 * How wide the columns are in a place of `room` pixels. The one that grows takes what is left, and when people gave that one a
 * size, the last one without a size does: their size counts. Columns that stay take at most half of the place, or on a phone
 * there would be no room for the others: then only the name of the row stays, if it is first.
 */
export function sizeColumns(
  columns: readonly ColumnPlace[],
  { sizes = {}, frozen }: ColumnState,
  room: number | null,
): ColumnSizes {
  const widths = columns.map(({ id, size = defaultColumnSize, minSize = defaultMinColumnSize }) =>
    Math.min(maxColumnSize, Math.max(minSize, sizes[id] ?? size)),
  );
  const total = widths.reduce((sum, width) => sum + width, 0);
  const name = nameColumnOf(columns);
  const growing = columns.findIndex(({ grow }) => grow);
  let wide = growing === -1 ? columns.findIndex((column) => column === name) : growing;
  if (wide !== -1 && sizes[columns[wide]!.id] !== undefined) {
    wide = columns.findLastIndex(({ id }) => sizes[id] === undefined);
    if (wide === -1) wide = columns.length - 1;
  }
  if (room !== null && room > total && wide !== -1) widths[wide]! += room - total;
  let count = columns.findIndex(({ id }) => id === (frozen === undefined ? name?.id : frozen)) + 1;
  const isTooWide = (number: number): boolean =>
    room !== null && widths.slice(0, number).reduce((sum, width) => sum + width, 0) > room / 2;
  while (count > 1 && isTooWide(count)) count -= 1;
  return { widths, frozen: count };
}

/** Moves a column to the place of another. `ids` are all columns in their order, also hidden ones. */
export function moveColumn(ids: readonly string[], id: string, step: -1 | 1, hidden: readonly string[] = []): string[] {
  const shown = ids.filter((one) => !hidden.includes(one));
  const target = shown[shown.indexOf(id) + step];
  const rest = ids.filter((one) => one !== id);
  if (target === undefined || !ids.includes(id)) return [...ids];
  rest.splice(rest.indexOf(target) + (step === 1 ? 1 : 0), 0, id);
  return rest;
}
