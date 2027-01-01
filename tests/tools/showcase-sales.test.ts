import { expect, test } from 'vitest';
import { askSales, channels, salesRoutes } from '../../apps/showcase/src/data/sales';

const hour = {
  from: Date.UTC(2026, 8, 28, 0),
  to: Date.UTC(2026, 8, 28, 1),
  routes: salesRoutes.map((_, index) => index),
};

test('ticket categories add up to all tickets in the hour', () => {
  const sales = askSales({ ...hour, channels: channels.map((_, index) => index) });
  expect(sales.numbers.tickets).toBe(76);
  expect(sales.kinds.reduce((total, { value }) => total + value, 0)).toBe(76);
  // 47 tickets on car ferries and 29 on ferries without cars. The fractions are .36, .28, .88, .06 and .42.
  expect(sales.kinds.map(({ value }) => value)).toEqual([40, 11, 10, 7, 8]);
});

test('the office supplies no counts for the online booking funnel', () => {
  const office = channels.findIndex(({ id }) => id === 'office');
  const sales = askSales({ ...hour, channels: [office] });
  expect(sales.funnel).toEqual([]);
  const website = channels.findIndex(({ id }) => id === 'website');
  const emptyOnline = askSales({ ...hour, routes: [], channels: [website] });
  expect(emptyOnline.funnel.map(({ value }) => value)).toEqual([0, 0, 0, 0]);
});
