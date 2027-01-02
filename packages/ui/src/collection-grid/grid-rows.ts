import type { Line } from '../core/lines';

/** One thing, and where it stands. */
export interface GridThing<Item> {
  key: string;
  item: Item;
  /** Among the rows that people see. */
  row: number;
  column: number;
  /** Among all things and the names of the groups, from 0. */
  line: number;
  /** The group it is in: the place of its first thing among all of them, which is its name for the page, and its row. */
  group: { start: number; row: number; name: string } | undefined;
}

export type GridRow<Item> =
  | { kind: 'group'; key: string; group: string; items: readonly Item[]; line: number; start: number }
  /** From `start` up to `end`, without it. */
  | { kind: 'items'; key: string; start: number; end: number };

/** Puts the lines beside each other. Each group starts a new row. */
export function gridRows<Item>(
  lines: readonly Line<Item>[],
  columns: number,
): { rows: GridRow<Item>[]; things: GridThing<Item>[]; lineCount: number } {
  const rows: GridRow<Item>[] = [];
  const things: GridThing<Item>[] = [];
  let group: GridThing<Item>['group'];
  for (const [line, one] of lines.entries()) {
    const index = things.length;
    if (one.kind === 'group') {
      group = { start: index, row: rows.length, name: one.group };
      rows.push({ kind: 'group', key: one.key, group: one.group, items: one.rows, line, start: index });
    }
    if (one.kind !== 'row') continue;
    const last = rows.at(-1);
    const isNew = last?.kind !== 'items' || last.end - last.start === columns;
    if (isNew) rows.push({ kind: 'items', key: `row:${one.key}`, start: index, end: index + 1 });
    else last.end = index + 1;
    things.push({
      key: one.key,
      item: one.row,
      row: rows.length - 1,
      column: isNew ? 0 : index - last.start,
      line,
      group,
    });
  }
  return { rows, things, lineCount: lines.length };
}

/**
 * The thing that a key goes to, and the column that Up and Down keep: a short row, as at the end of a group, does not change it.
 * `undefined` when the key is not about things.
 */
export function itemAfterKey({
  key,
  index,
  page,
  rows,
  things,
  direction,
  column: wanted,
  accepts = () => true,
}: {
  key: string;
  index: number;
  /** How many rows fit below each other. */
  page: number;
  rows: readonly GridRow<unknown>[];
  things: readonly GridThing<unknown>[];
  direction: 'ltr' | 'rtl';
  column: number | undefined;
  /** Up and Down go on in the same column over the others, for what is not about all things. */
  accepts?: ((index: number) => boolean) | undefined;
}): { index: number; column: number } | undefined {
  const thing = things[index];
  if (!thing) return undefined;
  const forward = direction === 'rtl' ? -1 : 1;
  const last = things.length - 1;
  const beside = { ArrowRight: index + forward, ArrowLeft: index - forward, Home: 0, End: last }[key];
  if (beside !== undefined) {
    const next = Math.min(last, Math.max(0, beside));
    return { index: next, column: things[next]?.column ?? 0 };
  }
  const by = { ArrowDown: 1, ArrowUp: -1, PageDown: page, PageUp: -page }[key];
  if (by === undefined) return undefined;
  const column = wanted ?? thing.column;
  const way = Math.sign(by);
  let left = Math.abs(by);
  let found = index;
  for (let row = thing.row + way; left > 0 && rows[row]; row += way) {
    const one = rows[row];
    if (one?.kind !== 'items') continue;
    const next = Math.min(one.start + column, one.end - 1);
    if (!accepts(next)) continue;
    found = next;
    left -= 1;
  }
  return { index: found, column };
}
