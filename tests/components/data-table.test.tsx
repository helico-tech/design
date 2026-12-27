import type { IdSet } from '@helico-tech/ui';
import { DataTable, type DataTableProps } from '@helico-tech/ui/table';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { type Customer, makeCustomers } from '../../apps/showcase/src/data/customers';
import { customerColumns } from '../../apps/showcase/src/pages/parts/customer-columns';
import { designs } from '../support/designs';
import { isInSight, pressTab, pressTabBack, renderAgainIn, renderIn, slot, slots } from '../support/render';

const idOf = ({ id }: Customer): string => id;
const customers = makeCustomers(5000);
const table = (props: Partial<DataTableProps<Customer>> = {}, width = 900): React.ReactElement => (
  <div style={{ width, height: 500 }}>
    <DataTable label="Customers" columns={customerColumns} rows={customers} getRowId={idOf} fill {...props} />
  </div>
);
const focusedRow = (): string | null | undefined => document.activeElement?.getAttribute('aria-rowindex');
const focusedCell = (): string | null | undefined => document.activeElement?.getAttribute('aria-colindex');
const row = (index: number): HTMLElement | null => document.querySelector(`[data-index="${index}"]`);
const scroller = (): HTMLElement => slot('table');
function isInView(element: Element): boolean {
  const [box, own] = [scroller().getBoundingClientRect(), element.getBoundingClientRect()];
  return own.top >= box.top && own.bottom <= box.bottom;
}
/** Until the rows of that place are there. */
const scrollTo = async (top: number): Promise<void> => {
  scroller().scrollTop = top;
  await expect.poll(() => slots('table-row').some(isInView)).toBe(true);
};

describe.each(designs)('DataTable in $id', (design) => {
  test('has only the rows on the screen in the page, and says how many there are', async () => {
    const screen = await renderIn(design, table());
    const grid = screen.getByRole('grid', { name: 'Customers' });
    await expect.element(grid).toHaveAttribute('aria-rowcount', '5001');
    await expect.element(grid).toHaveAttribute('aria-colcount', '24');
    expect(slots('table-row').length).toBeLessThan(60);
    await scrollTo(60_000);
    expect(slots('table-row').length).toBeLessThan(60);
    // The bar at the side says how much there is, and does not jump.
    const size = row(0)!.getBoundingClientRect().height;
    expect(Math.abs(scroller().scrollHeight - 5000 * size)).toBeLessThan(200);
  });

  test('keeps the focus on a row that people scroll away from', async () => {
    await renderIn(design, table());
    await pressTab();
    await pressTab();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(focusedRow()).toBe('4');
    await scrollTo(80_000);
    expect(focusedRow()).toBe('4');
    expect(isInView(row(2)!)).toBe(false);
    // The next key goes on from there, and brings it back into view.
    await userEvent.keyboard('{ArrowDown}');
    expect(focusedRow()).toBe('5');
    await expect.poll(() => isInView(row(3)!)).toBe(true);
  });

  test('goes to the first, the last and the next page of rows, and into the cells', async () => {
    await renderIn(design, table());
    await pressTab();
    await pressTab();
    expect(focusedRow()).toBe('2');
    await userEvent.keyboard('{End}');
    expect(focusedRow()).toBe('5001');
    await expect.poll(() => isInView(row(4999)!)).toBe(true);
    await userEvent.keyboard('{Home}');
    expect(focusedRow()).toBe('2');
    await userEvent.keyboard('{PageDown}');
    expect(Number(focusedRow())).toBeGreaterThan(6);
    await userEvent.keyboard('{PageUp}');
    expect(focusedRow()).toBe('2');
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(focusedCell()).toBe('2');
    await userEvent.keyboard('{End}');
    expect(focusedCell()).toBe('24');
    await expect.poll(() => isInSight(document.activeElement!)).toBe(true);
    await userEvent.keyboard('{Home}{ArrowLeft}');
    expect(focusedRow()).toBe('2');
  });

  test('goes the other way into the cells when the page reads from right to left', async () => {
    await renderIn(design, table(), { direction: 'rtl' });
    await pressTab();
    await pressTab();
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowRight}');
    expect(focusedCell()).toBe('1');
  });

  test('is two stops for the Tab key: the names of the columns and the rows', async () => {
    await renderIn(
      design,
      <>
        <button type="button">Before</button>
        {table({ onRowPress: () => undefined, rows: customers.slice(0, 5) })}
        <button type="button">After</button>
      </>,
    );
    await pressTab();
    await pressTab();
    expect(document.activeElement?.closest('[data-slot="table-head"]')).not.toBeNull();
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toHaveAttribute('data-slot', 'data-table-menu');
    await pressTab();
    expect(focusedRow()).toBe('2');
    // The name of the row that has the keys is a button.
    await pressTab();
    expect(document.activeElement).toHaveAttribute('data-slot', 'table-link');
    await pressTab();
    expect(document.activeElement).toHaveTextContent('After');
    await pressTabBack();
    await pressTabBack();
    expect(focusedRow()).toBe('2');
  });

  test('gives the focus to the row that takes the place of a row that is gone', async () => {
    const four = customers.slice(0, 4);
    const screen = await renderAgainIn(design, table({ rows: four }));
    await pressTab();
    await pressTab();
    await userEvent.keyboard('{ArrowDown}');
    await screen.rerender(table({ rows: four.filter((_, index) => index !== 1) }));
    expect(focusedRow()).toBe('3');
    expect(document.activeElement?.textContent).toContain(four[2]!.name);
    await screen.rerender(table({ rows: [] }));
    expect(document.activeElement).toBe(scroller());
  });

  test('chooses with the space bar and Shift, and keeps the choice and the keys when it sorts', async () => {
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    const screen = await renderIn(design, table({ selectable: true, onSelectionChange }));
    await pressTab();
    await pressTab();
    await userEvent.keyboard(' {Shift>}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}{/Shift}');
    expect([...onSelectionChange.mock.lastCall![0].ids]).toEqual(customers.slice(0, 3).map(idOf));
    const calls = onSelectionChange.mock.calls.length;
    await screen.getByRole('button', { name: 'Customer', exact: true }).click();
    expect(onSelectionChange).toHaveBeenCalledTimes(calls);
    await pressTab();
    expect(document.activeElement?.textContent).toContain(customers[2]!.name);
    await expect.element(screen.getByRole('status')).toHaveTextContent('Selected: 3');
  });

  test('opens a row with Enter, and changes a cell', async () => {
    const onRowPress = vi.fn<(row: Customer) => void>();
    const onCellEdit = vi.fn(() => 'Not a person');
    await renderIn(design, table({ onRowPress, onCellEdit }));
    await pressTab();
    await pressTab();
    await userEvent.keyboard('{Enter}');
    expect(onRowPress.mock.calls[0]?.[0]).toBe(customers[0]);
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{Enter}');
    await userEvent.fill(document.activeElement!, 'Nobody');
    await userEvent.keyboard('{Enter}');
    expect(onCellEdit).toHaveBeenCalledWith(customers[0], 'contact', 'Nobody');
    await expect.element(page.getByRole('alert')).toHaveTextContent('Not saved: Not a person');
    await userEvent.keyboard('{Escape}');
    // Back on the cell, and not at the top of the page.
    expect(focusedCell()).toBe('5');
  });

  test('puts the points of numbers with 0, 2 and 3 digits below each other', async () => {
    await renderIn(design, table({ rows: customers.slice(0, 40) }));
    const places = slots('table-cell')
      .filter((cell) => cell.dataset['label'] === 'Balance')
      .map((cell) => {
        const words = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
        for (let text = words.nextNode(); text; text = words.nextNode()) {
          const index = (text.textContent ?? '').indexOf('.');
          if (index === -1) continue;
          const range = document.createRange();
          range.setStart(text, index);
          range.setEnd(text, index + 1);
          return range.getBoundingClientRect().left;
        }
        return Number.NaN;
      });
    expect(places).toHaveLength(40);
    expect(Math.max(...places) - Math.min(...places)).toBeLessThanOrEqual(0.5);
  });
});

test('says how many are chosen, also when that is everything on the server', async () => {
  const everyone: IdSet = { mode: 'exclude', ids: new Set() };
  const screen = await renderIn(designs[0]!, table({ selectable: true, selection: everyone, total: 90_000 }));
  await expect.element(screen.getByRole('status')).toHaveTextContent('Selected: all 90,000');
});

test('draws its rows in parts without a slot, or Chromium looks at every cell for each row that comes', async () => {
  await renderIn(designs[0]!, table());
  await expect.poll(() => slots('data-table-space').length).toBeGreaterThan(1);
  const parts = [...slot('table-grid').querySelectorAll(':scope > tbody')];
  expect(parts.length).toBeGreaterThan(4);
  for (const part of parts) expect(part.getAttribute('data-slot')).toBeNull();
  for (const part of parts) expect(part.querySelectorAll('[data-index]').length).toBeLessThanOrEqual(4);
});

test('has groups, rows in rows and details, which the arrows open and close', async () => {
  const [first, second, third] = customers as [Customer, Customer, Customer];
  const few = { rows: [first, second], columns: customerColumns.slice(0, 2) };
  const screen = await renderAgainIn(
    designs[0]!,
    table({ ...few, groups: { of: ({ id }) => (id === first.id ? 'North' : 'South') } }),
  );
  await expect.element(screen.getByRole('treegrid')).toBeVisible();
  const levels = (): (string | null)[] =>
    [...document.querySelectorAll('[data-index]')].map((one) => one.getAttribute('aria-level'));
  expect(levels()).toEqual(['1', '2', '1', '2']);
  await pressTab();
  await pressTab();
  await userEvent.keyboard('{ArrowLeft}');
  expect(levels()).toEqual(['1', '1', '2']);
  expect(row(0)!.getAttribute('aria-expanded')).toBe('false');
  await userEvent.keyboard('{ArrowRight}');
  expect(levels()).toEqual(['1', '2', '1', '2']);

  await screen.rerender(table({ ...few, getChildren: (one) => (one === first ? [third] : null) }));
  await userEvent.keyboard('{Home}{ArrowRight}{ArrowDown}');
  expect(document.activeElement?.textContent).toContain(third.name);
  // To the row that it is in, and then that one closes.
  await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
  expect(levels()).toEqual(['1', '1']);

  // Groups are open at the start, and the rows in them are not.
  const groups = { of: ({ country }: Customer) => country };
  await screen.rerender(table({ ...few, groups, renderDetail: ({ route }) => `Goes ${route}` }));
  expect(slots('data-table-detail')).toHaveLength(0);
  await screen.rerender(table({ ...few, renderDetail: ({ route }) => `Goes ${route}` }));
  await userEvent.keyboard('{Home}{ArrowRight}');
  expect(slot('data-table-detail').textContent).toBe(`Goes ${first.route}`);
});

test('asks for more rows near the end, and with a button when they did not come', async () => {
  const onMore = vi.fn<() => void>();
  const few = { rows: customers.slice(0, 200), onMore };
  const screen = await renderAgainIn(designs[0]!, table({ ...few, more: 'ready' }));
  await scrollTo(1000);
  expect(onMore).not.toHaveBeenCalled();
  await scrollTo(100_000);
  await expect.poll(() => onMore.mock.calls.length).toBe(1);
  await screen.rerender(table({ ...few, more: 'failed' }));
  await scrollTo(100_000);
  expect(onMore).toHaveBeenCalledTimes(1);
  await screen.getByRole('button', { name: 'Try again' }).click();
  expect(onMore).toHaveBeenCalledTimes(2);
});
