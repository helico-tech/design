import { everything, hasId, type IdSet } from './id-set';

/*
 * A table with groups, a tree and a list are the same for who draws rows: lines below each other, of which only those on the
 * screen exist. This makes the lines, from data that has groups or children.
 */

export interface RowLine<Row> {
  kind: 'row';
  /** Of the row. Unique among all lines. */
  key: string;
  row: Row;
  /** 0 at the top, and in a group. */
  depth: number;
  /** For screen readers: from 1, and a row in a group is one below the group. */
  level: number;
  /** The key of the row that this one is in. */
  parent: string | undefined;
  /** Whether it has rows below it that people can open, and whether they did. */
  canOpen: boolean;
  isOpen: boolean;
  /** Its place among the rows of the same parent, from 1, and how many there are. For screen readers. */
  place: number;
  setSize: number;
}
/** The line above the rows of one group. */
export interface GroupLine<Row> {
  kind: 'group';
  key: string;
  group: string;
  rows: readonly Row[];
  isOpen: boolean;
}
/** What a row shows below itself, as wide as the list. */
export interface DetailLine<Row> {
  kind: 'detail';
  key: string;
  row: Row;
  level: number;
}
export type Line<Row> = DetailLine<Row> | GroupLine<Row> | RowLine<Row>;

export interface LinesOptions<Row> {
  rows: readonly Row[];
  getKey: (row: Row) => string;
  /** The name of the group. The groups stand in the order in which their first rows come in `rows`, whatever sorts them. */
  groupOf?: ((row: Row) => string) | undefined;
  /** `null` or an empty list: it has none. `undefined`: nobody has asked yet, and `canOpen` decides. */
  getChildren?: ((row: Row) => readonly Row[] | null | undefined) | undefined;
  /** For a row whose children are not known. */
  canOpen?: ((row: Row) => boolean) | undefined;
  /** Sorts the rows of one parent or group. */
  sort?: ((rows: readonly Row[]) => readonly Row[]) | undefined;
  hasDetail?: ((row: Row) => boolean) | undefined;
  /** The keys of open rows. A detail is open together with its row. */
  open: IdSet;
  /** The names of open groups. Not in `open`, because groups are open at the start and rows are not. */
  openGroups?: IdSet;
}

const groupKey = (group: string): string => `group:${group}`;
export const detailKey = (row: string): string => `detail:${row}`;

export function makeLines<Row>({
  rows,
  getKey,
  groupOf,
  getChildren,
  canOpen,
  sort = (same) => same,
  hasDetail,
  open,
  openGroups = everything,
}: LinesOptions<Row>): Line<Row>[] {
  const lines: Line<Row>[] = [];
  const add = (siblings: readonly Row[], depth: number, parent: string | undefined): void => {
    for (const [index, row] of siblings.entries()) {
      const key = getKey(row);
      const children = getChildren?.(row);
      const detail = hasDetail?.(row) ?? false;
      const mayOpen = detail || (children ? children.length > 0 : children === undefined && (canOpen?.(row) ?? false));
      const isOpen = mayOpen && hasId(open, key);
      const level = depth + (groupOf ? 2 : 1);
      lines.push({
        kind: 'row',
        key,
        row,
        depth,
        level,
        parent,
        canOpen: mayOpen,
        isOpen,
        place: index + 1,
        setSize: siblings.length,
      });
      if (!isOpen) continue;
      if (detail) lines.push({ kind: 'detail', key: detailKey(key), row, level: level + 1 });
      if (children) add(sort(children), depth + 1, key);
    }
  };
  if (!groupOf) {
    add(sort(rows), 0, undefined);
    return lines;
  }
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    const group = groupOf(row);
    const members = groups.get(group);
    if (members) members.push(row);
    else groups.set(group, [row]);
  }
  for (const [group, members] of groups) {
    const key = groupKey(group);
    const isOpen = hasId(openGroups, group);
    lines.push({ kind: 'group', key, group, rows: members, isOpen });
    if (isOpen) add(sort(members), 0, key);
  }
  return lines;
}
