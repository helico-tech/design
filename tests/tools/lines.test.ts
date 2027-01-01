import { describe, expect, test } from 'vitest';
import {
  countIds,
  everything,
  forNewQuestion,
  hasId,
  nothing,
  only,
  shareOf,
  withIds,
} from '../../packages/ui/src/core/id-set.ts';
import { keysBetween, lineAfterKey, lineWithText } from '../../packages/ui/src/core/line-keys.ts';
import { detailKey, makeLines } from '../../packages/ui/src/core/lines.ts';
import {
  isWithin,
  moveBeside,
  placeAfterStep,
  sideAt,
  treeTarget,
  treeTargetAfterStep,
} from '../../packages/ui/src/core/order.ts';
import { sortedBy } from '../../packages/ui/src/core/sort-rows.ts';
import {
  lastFrozen,
  moveColumn,
  orderColumns,
  shownColumns,
  sizeColumns,
} from '../../packages/ui/src/data-table/columns.ts';

/** The rules that `DataTable`, `List` and `Tree` share, without a page. */

describe('a choice', () => {
  test('of everything is not the same as all names on this page', () => {
    const page = ['a', 'b'];
    const allHere = withIds(nothing, page, true);
    expect(allHere).toEqual({ mode: 'include', ids: new Set(page) });
    expect([countIds(allHere, 5000), countIds(everything, 5000)]).toEqual([2, 5000]);
    expect([hasId(allHere, 'c'), hasId(everything, 'c')]).toEqual([false, true]);
  });

  test('of everything but one names that one, and gets it back', () => {
    const but = withIds(everything, ['a'], false);
    expect([hasId(but, 'a'), hasId(but, 'b'), countIds(but, 10)]).toEqual([false, true, 9]);
    expect(withIds(but, ['a'], true)).toEqual(everything);
  });

  test('stays the same object when nothing changes', () => {
    const one = only('a');
    expect(withIds(one, ['a'], true)).toBe(one);
    expect(withIds(one, ['b'], false)).toBe(one);
  });

  test('says how much of a page is in it', () => {
    expect([shareOf(only('a'), ['a']), shareOf(only('a'), ['a', 'b']), shareOf(only('c'), ['a'])]).toEqual([
      'all',
      'some',
      'none',
    ]);
    expect(shareOf(everything, [])).toBe('none');
  });

  test('keeps names after another question, and not "all"', () => {
    const one = only('a');
    expect(forNewQuestion(one)).toBe(one);
    expect(forNewQuestion(everything)).toBe(nothing);
  });
});

describe('the keys', () => {
  test('stop at the ends', () => {
    expect(lineAfterKey('ArrowUp', 0, 5, 10)).toBe(0);
    expect(lineAfterKey('PageDown', 2, 5, 10)).toBe(4);
    expect(lineAfterKey('End', 0, 0, 10)).toBeUndefined();
    expect(lineAfterKey('a', 0, 5, 10)).toBeUndefined();
  });

  test('find a word, and with one letter again the next one', () => {
    const names = ['Anker', 'Énkel', 'Eiland', 'Egmond'];
    const find = (typed: string, from: number): number => lineWithText(typed, from, names.length, (at) => names[at]);
    expect([find('e', 0), find('e', 1), find('ee', 2), find('e', 3)]).toEqual([1, 2, 3, 1]);
    expect(find('eg', 1)).toBe(3);
    expect(find('x', 0)).toBe(-1);
  });

  test('take a range in both directions, and one line when the start is gone', () => {
    const keys = ['a', 'b', 'c', 'd'];
    expect(keysBetween(keys, 'c', 'b')).toEqual(['b', 'c']);
    expect(keysBetween(keys, 'x', 'b')).toEqual(['b']);
    expect(keysBetween(keys, 'a', 'x')).toEqual([]);
  });
});

interface Node {
  id: string;
  group?: string;
  children?: readonly Node[] | null;
}

describe('lines', () => {
  const getKey = ({ id }: Node): string => id;
  const tree: Node[] = [{ id: 'a', children: [{ id: 'a1' }, { id: 'a2', children: [{ id: 'x' }] }] }, { id: 'b' }];
  const getChildren = ({ children }: Node): readonly Node[] | null | undefined => children;

  test('of children say their level and their place', () => {
    const lines = makeLines({ rows: tree, getKey, getChildren, open: only('a') });
    expect(
      lines.map((line) => line.kind === 'row' && [line.key, line.depth, line.parent, line.place, line.setSize]),
    ).toEqual([
      ['a', 0, undefined, 1, 2],
      ['a1', 1, 'a', 1, 2],
      ['a2', 1, 'a', 2, 2],
      ['b', 0, undefined, 2, 2],
    ]);
  });

  test('of a branch that nobody asked for yet can open when the app says so', () => {
    const [a, b] = makeLines({
      rows: [{ id: 'a' }, { id: 'b', children: [] }],
      getKey,
      getChildren,
      canOpen: () => true,
      open: nothing,
    });
    expect(a).toMatchObject({ canOpen: true, isOpen: false });
    expect(b).toMatchObject({ canOpen: false });
  });

  test('sort in each group, and leave the groups where they are', () => {
    const rows: Node[] = [
      { id: '3', group: 'late' },
      { id: '2', group: 'early' },
      { id: '1', group: 'late' },
    ];
    const lines = makeLines({
      rows,
      getKey,
      groupOf: ({ group }) => group ?? '',
      sort: (same) => same.toSorted((a, b) => a.id.localeCompare(b.id)),
      open: nothing,
      openGroups: withIds(everything, ['early'], false),
    });
    expect(lines.map(({ key }) => key)).toEqual(['group:late', '1', '3', 'group:early']);
  });

  test('have a detail below an open row', () => {
    const lines = makeLines({ rows: [{ id: 'a' }], getKey, hasDetail: () => true, open: only('a') });
    expect(lines.map(({ key }) => key)).toEqual(['a', detailKey('a')]);
  });
});

test('sorts numbers in words, and puts what is missing last both ways', () => {
  const rows = [{ v: 'Pier 10' }, { v: null }, { v: 'Pier 9' }];
  const by = ({ v }: { v: string | null }): string | null => v;
  expect(sortedBy(rows, by, 'ascending', 'en').map(by)).toEqual(['Pier 9', 'Pier 10', null]);
  expect(sortedBy(rows, by, 'descending', 'en').map(by)).toEqual(['Pier 10', 'Pier 9', null]);
});

describe('order', () => {
  const keys = ['a', 'b', 'c'];
  test('puts one beside another, and gives the same list when it is there', () => {
    expect(moveBeside(keys, 'a', { key: 'c', side: 'after' })).toEqual(['b', 'c', 'a']);
    expect(moveBeside(keys, 'c', { key: 'a', side: 'before' })).toEqual(['c', 'a', 'b']);
    expect(moveBeside(keys, 'a', { key: 'b', side: 'before' })).toBe(keys);
    expect(moveBeside(keys, 'a', { key: 'x', side: 'before' })).toBe(keys);
  });

  test('has no step past the ends', () => {
    expect(placeAfterStep(keys, 'a', 'up')).toBeUndefined();
    expect(placeAfterStep(keys, 'a', 'first')).toBeUndefined();
    expect(placeAfterStep(keys, 'a', 'last')).toEqual({ key: 'c', side: 'after' });
  });

  test('has a middle only for a branch', () => {
    expect([sideAt(0.4, true), sideAt(0.4, false), sideAt(0.9, true)]).toEqual(['inside', 'before', 'after']);
  });

  const places = [
    { key: 'a', parent: undefined },
    { key: 'a1', parent: 'a' },
    { key: 'a2', parent: 'a' },
    { key: 'b', parent: undefined },
  ];
  test('never puts a branch into itself', () => {
    expect(isWithin(places, 'a1', 'a')).toBe(true);
    expect(treeTarget(places, 'a', { key: 'a1', side: 'before' })).toBeUndefined();
    expect(treeTarget(places, 'a', { key: 'a', side: 'inside' })).toBeUndefined();
  });

  test('counts a place without the one that moves', () => {
    expect(treeTarget(places, 'a1', { key: 'a2', side: 'after' })).toEqual({ parent: 'a', index: 1 });
    expect(treeTarget(places, 'b', { key: 'a', side: 'inside' })).toEqual({ parent: 'a', index: 2 });
    expect(treeTarget(places, 'a1', { key: 'a2', side: 'before' })).toBeUndefined();
  });

  test('goes out of a branch, and into the one above', () => {
    expect(treeTargetAfterStep(places, 'a2', 'out', () => true)).toEqual({ parent: undefined, index: 1 });
    expect(treeTargetAfterStep(places, 'b', 'out', () => true)).toBeUndefined();
    expect(treeTargetAfterStep(places, 'b', 'in', () => true)).toEqual({ parent: 'a', index: 2 });
    expect(treeTargetAfterStep(places, 'b', 'in', () => false)).toBeUndefined();
  });
});

describe('columns', () => {
  const columns = [{ id: 'name', rowHeader: true }, { id: 'city' }, { id: 'new' }, { id: 'plan' }];
  const ids = (list: readonly { id: string }[]): string[] => list.map(({ id }) => id);

  test('that the user never saw stand where the app has them', () => {
    expect(ids(orderColumns(columns, ['plan', 'gone', 'city', 'name']))).toEqual(['plan', 'city', 'new', 'name']);
  });

  test('always have the name of the row', () => {
    expect(ids(shownColumns(columns, { hidden: ['name', 'city'] }))).toEqual(['name', 'new', 'plan']);
  });

  test('move past a hidden one', () => {
    expect(moveColumn(ids(columns), 'plan', -1, ['new'])).toEqual(['name', 'plan', 'city', 'new']);
    expect(moveColumn(ids(columns), 'name', -1)).toEqual(ids(columns));
  });

  test('that stay take at most half of the place', () => {
    const wide = ['name', 'city', 'new', 'plan', 'a', 'b', 'c', 'd'].map((id) => ({ id, size: 200 }));
    expect(sizeColumns(wide, { frozen: 'new' }, 1300).frozen).toBe(3);
    expect(sizeColumns(wide, { frozen: 'new' }, 1000).frozen).toBe(2);
    expect(sizeColumns(wide, { frozen: 'new' }, 320).frozen).toBe(1);
    expect(sizeColumns(wide, { frozen: null }, 320).frozen).toBe(0);
  });

  test('give the room that is left to the name', () => {
    expect(sizeColumns([{ id: 'name' }, { id: 'city', size: 100 }], {}, 500).widths).toEqual([400, 100]);
  });

  test('give it to the last one without a size, when people gave the name one', () => {
    const own = [{ id: 'name' }, { id: 'city', size: 100 }, { id: 'plan', size: 100 }];
    expect(sizeColumns(own, { sizes: { name: 150 } }, 500).widths).toEqual([150, 100, 250]);
    expect(sizeColumns(own, { sizes: { name: 150, plan: 80 } }, 500).widths).toEqual([150, 270, 80]);
    // Of all three, and there is still no empty place behind them.
    expect(sizeColumns(own, { sizes: { name: 150, city: 90, plan: 80 } }, 500).widths).toEqual([150, 90, 260]);
  });

  test('stay up to the one before, when the last one that stays is hidden', () => {
    const own = ['name', 'city', 'plan'].map((id) => ({ id }));
    const last = (state: Parameters<typeof lastFrozen>[2]) => lastFrozen(own, shownColumns(own, state), state);
    expect(last({ frozen: 'plan' })).toBe('plan');
    expect(last({ frozen: 'plan', hidden: ['plan'] })).toBe('city');
    expect(last({ frozen: 'plan', hidden: ['plan', 'city'] })).toBe('name');
    expect(last({ frozen: 'city', hidden: ['city'], order: ['city', 'name', 'plan'] })).toBe(null);
    expect([last({ frozen: null }), last({}), last({ frozen: 'gone' })]).toEqual([null, undefined, undefined]);
  });
});
