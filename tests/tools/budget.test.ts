import { budget, checkBudget } from '@helico-tech/design-build/budget';
import { expect, test } from 'vitest';

const parts = (count: number, size = 1000): Map<string, number> =>
  new Map(Array.from({ length: count }, (_, index) => [`part-${index}`, size]));
const most = (count: number): number => budget.base + count * budget.perComponent;

test('the whole may grow with each component, and not without one', () => {
  expect(checkBudget(most(31), parts(31))).toEqual([]);
  expect(checkBudget(most(31) + 1, parts(31))).toEqual([expect.stringContaining('All 31 components together')]);
  expect(checkBudget(most(31) + 1, parts(32))).toEqual([]);
});

test('is no wider for 31 components than the fixed limit of 21 kB that it replaced', () => {
  expect(most(31)).toBeLessThanOrEqual(21 * 1024);
});

test('one heavy component is named, also when the whole is light', () => {
  const heavy = new Map([...parts(30), ['tag', budget.alone + 1]]);
  expect(checkBudget(1, heavy)).toEqual([expect.stringMatching(/^tag\.css is /)]);
});

test('an exception has a limit too', () => {
  const [[name, size] = ['', 0]] = Object.entries(budget.exceptions);
  expect(checkBudget(1, new Map([[name, size]]))).toEqual([]);
  expect(checkBudget(1, new Map([[name, size + 1]]))).toHaveLength(1);
});

test('weighing nothing is a mistake and not a success', () => {
  expect(checkBudget(0, new Map())).toHaveLength(1);
});
