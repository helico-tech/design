import { expect, test } from 'vitest';
import { type Filter, filtersToText, passesFilters, textToFilters } from '../../packages/ui/src/filter-bar/filters.ts';

const filters: Filter[] = [
  { field: 'status', test: 'is', values: ['late', 'a.b,c~d%'] },
  { field: 'score', test: 'empty', values: [] },
];

test('filters come back from the address as they were', () => {
  expect(filtersToText(filters)).toBe('status.is.late,a%2eb%2cc%7ed%25~score.empty.');
  expect(textToFilters(filtersToText(filters))).toEqual(filters);
});

test('an address that somebody changed gives what can be read', () => {
  expect(textToFilters('')).toEqual([]);
  expect(textToFilters('status~status.nope.x~.is.x~status.is.~status.is.late')).toEqual([
    { field: 'status', test: 'is', values: ['late'] },
  ]);
});

test('several values are any of them, or none of them', () => {
  const pass = (how: Filter['test'], values: string[], fact: number | string | string[] | null): boolean =>
    passesFilters([{ field: 'x', test: how, values }], () => fact);
  expect([pass('is', ['a', 'b'], 'b'), pass('isNot', ['a', 'b'], 'b'), pass('is', ['a'], ['a', 'c'])]).toEqual([
    true,
    false,
    true,
  ]);
  expect([pass('more', ['9'], 10), pass('less', ['9'], 10), pass('more', ['9'], null)]).toEqual([true, false, false]);
  expect([pass('contains', ['LAND'], 'Eiland'), pass('empty', [], null), pass('notEmpty', [], 0)]).toEqual([
    true,
    true,
    true,
  ]);
  // A filter without a value asks nothing yet.
  expect(pass('is', [], 'b')).toBe(true);
});
