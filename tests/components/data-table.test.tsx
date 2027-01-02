import { DesignProvider, FormattedNumber, type IdSet, MenuItem, nothing, only } from '@helico-tech/ui';
import { DataTable, type CellFieldProps, type DataTableColumn, type DataTableProps } from '@helico-tech/ui/table';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, onTestFinished, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { type Customer, makeCustomers } from '../../apps/showcase/src/data/customers';
import { customerColumns } from '../../apps/showcase/src/pages/parts/customer-columns';
import { designs, packagedDesigns } from '../support/designs';
import {
  hydrate,
  isInSight,
  pressTab,
  pressTabBack,
  renderAgainIn,
  renderIn,
  settle,
  settleSize,
  slot,
  slots,
} from '../support/render';
import { takeConsoleMessages } from '../support/setup';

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
/** Two parts of the table say something: what is chosen, and where a column went. */
const said = (): string => [...document.querySelectorAll('[role="status"]')].map((one) => one.textContent).join('');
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

  test('starts at a remembered row before focus enters the table', async () => {
    const onActiveIdChange = vi.fn();
    await renderIn(design, table({ defaultActiveId: customers[2499]!.id, onActiveIdChange }));
    await expect.poll(() => isInView(row(2499)!)).toBe(true);
    expect(row(2499)?.tabIndex).toBe(0);
    expect(onActiveIdChange).not.toHaveBeenCalled();
    row(2499)!.focus();
    expect(focusedRow()).toBe('2501');
    await userEvent.keyboard('{ArrowDown}');
    expect(onActiveIdChange).toHaveBeenLastCalledWith(customers[2500]!.id);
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

  test('shows all of a far row whose neighbours are higher than it thought, also when the browser draws late', async () => {
    const columns: DataTableColumn<Customer>[] = [
      {
        id: 'name',
        header: 'Name',
        rowHeader: true,
        cell: (one) => <div style={{ height: customers.indexOf(one) > 4900 ? 70 : 10 }}>{one.name}</div>,
      },
    ];
    await renderIn(design, table({ columns }));
    await settle();
    const start = row(0)!;
    start.focus();
    start.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
    await expect.poll(focusedRow, { interval: 0 }).toBe('5001');
    // Something else in the app keeps the browser busy before it can measure the new rows.
    const end = performance.now() + 400;
    while (performance.now() < end);
    // It is in view now, and the rows are measured after this.
    await settle(300);
    // Less than a pixel can be left: the browser scrolls to whole ones.
    const hidden = (): number => row(4999)!.getBoundingClientRect().bottom - scroller().getBoundingClientRect().bottom;
    await expect.poll(hidden).toBeLessThan(1);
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
    await expect.poll(said).toBe('Selected: 3');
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
          // WebKit gives the place of a range in whole pixels, so an element stands before the point for a moment.
          const mark = document.createElement('span');
          mark.style.display = 'inline-block';
          (text as Text).splitText(index).before(mark);
          const { left } = mark.getBoundingClientRect();
          mark.remove();
          cell.normalize();
          return left;
        }
        return Number.NaN;
      });
    expect(places).toHaveLength(40);
    expect(Math.max(...places) - Math.min(...places)).toBeLessThanOrEqual(0.5);
  });

  test('copies adjacent cells without splitting a number or adding padding', async () => {
    const values = [-5.1, 12.5];
    const show = (decimalRoom: number) =>
      table({
        rows: customers.slice(0, 1),
        columns: values.map((value, index) => ({
          id: `amount-${index}`,
          header: `Amount ${index + 1}`,
          align: 'end',
          cell: () => (
            <FormattedNumber
              value={value}
              decimalRoom={decimalRoom}
              format={index ? { minimumFractionDigits: 2 } : undefined}
            />
          ),
        })),
      });
    const text = (): string => {
      const [first, last] = slots('formatted-number');
      const range = document.createRange();
      range.setStart(first!, 0);
      range.setEnd(last!, last!.childNodes.length);
      const selection = getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      const copied = selection.toString();
      selection.removeAllRanges();
      return copied;
    };

    const screen = await renderAgainIn(design, show(0), { locale: 'en-US' });
    const unpadded = text();
    expect(unpadded).toBe('-5.1\t12.50');
    await screen.rerender(show(2));
    expect(text()).toBe(unpadded);
    await expect.element(screen.getByRole('rowheader', { name: '-5.1', exact: true })).toBeVisible();
    await expect.element(screen.getByRole('gridcell', { name: '12.50', exact: true })).toBeVisible();
  });
});

test('keeps a visible customer in place when the old focus rows are replaced with space', async () => {
  const pebblework = designs.find(({ id }) => id === 'pebblework')!;
  await renderIn(
    pebblework,
    table({ columns: customerColumns.slice(0, 5), rows: customers.slice(0, 200), narrow: 'blocks' }, 320),
  );
  scroller().scrollTop = 5000;
  await settleSize();
  expect(row(0)).not.toBeNull();
  const customer = slots('table-row').find(isInView)!;
  const before = customer.getBoundingClientRect().top;
  customer.focus({ preventScroll: true });
  await expect.poll(() => row(0)).toBeNull();
  expect(Math.abs(customer.getBoundingClientRect().top - before)).toBeLessThanOrEqual(1);
});

test('says how many are chosen, also when that is everything on the server', async () => {
  const everyone: IdSet = { mode: 'exclude', ids: new Set() };
  await renderIn(designs[0]!, table({ selectable: true, selection: everyone, total: 90_000 }));
  await expect.poll(said).toBe('Selected: all 90,000');
});

test('draws its rows in parts without a slot, or Chromium looks at every cell for each row that comes', async () => {
  await renderIn(designs[0]!, table());
  await expect.poll(() => slots('data-table-space').length).toBeGreaterThan(1);
  const parts = [...slot('table-grid').querySelectorAll(':scope > tbody')];
  expect(parts.length).toBeGreaterThan(4);
  for (const part of parts) expect(part.getAttribute('data-slot')).toBeNull();
  for (const part of parts) expect(part.querySelectorAll('[data-index]').length).toBeLessThanOrEqual(4);
});

test.each(designs)('has groups, rows in rows and details in $id, which the arrows open and close', async (design) => {
  const [first, second, third] = customers as [Customer, Customer, Customer];
  const few = { rows: [first, second], columns: customerColumns.slice(0, 2) };
  const screen = await renderAgainIn(
    design,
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

test.each(designs)(
  'asks for more rows near the end in $id, and with a button when they did not come',
  async (design) => {
    const onMore = vi.fn<() => void>();
    const few = { rows: customers.slice(0, 200), onMore };
    const screen = await renderAgainIn(design, table({ ...few, more: 'ready' }));
    await scrollTo(1000);
    expect(onMore).not.toHaveBeenCalled();
    await scrollTo(100_000);
    await expect.poll(() => onMore.mock.calls.length).toBe(1);
    await screen.rerender(table({ ...few, more: 'failed' }));
    await scrollTo(100_000);
    expect(onMore).toHaveBeenCalledTimes(1);
    await screen.getByRole('button', { name: 'Try again' }).click();
    expect(onMore).toHaveBeenCalledTimes(2);
  },
);

test('keeps the keys when the button for more goes away, and says how many there are', async () => {
  const onMore = vi.fn();
  const part = { rows: customers.slice(0, 4), total: 7, onMore };
  const rows = (): string | null => slot('table-grid').getAttribute('aria-rowcount');
  const screen = await renderAgainIn(designs[0]!, table({ ...part, more: 'failed' }));
  await screen.getByRole('button', { name: 'Try again' }).click();
  expect(onMore).toHaveBeenCalledOnce();
  expect(rows()).toBe('8');
  await screen.rerender(table({ ...part, more: 'loading' }));
  expect(slot('data-table-more').dataset['loading']).toBe('');
  await screen.rerender(table({ ...part, rows: customers.slice(0, 7) }));
  expect(focusedRow()).toBe('5');
  await userEvent.keyboard('{ArrowDown}');
  expect(focusedRow()).toBe('6');
  // The names of groups are rows too, and nobody knows how many the rest has.
  const groups = { of: ({ country }: Customer) => country };
  await screen.rerender(table({ ...part, groups }));
  expect(rows()).toBe('-1');
  await screen.rerender(table({ ...part, rows: customers.slice(0, 7), groups }));
  expect(rows()).toBe(String(document.querySelectorAll('[data-index]').length + 1));
});

test('does not say how many rows there are when more can come and nobody knows how many', async () => {
  const part = { rows: customers.slice(0, 30), onMore: () => undefined };
  const rows = (): string | null => slot('table-grid').getAttribute('aria-rowcount');
  const screen = await renderAgainIn(designs[0]!, table({ ...part, more: 'ready' }));
  expect(rows()).toBe('-1');
  await screen.rerender(table({ ...part, more: 'failed' }));
  expect(rows()).toBe('-1');
  await screen.rerender(table(part));
  expect(rows()).toBe('31');
});

test('asks by itself only as long as rows come into view, and not into groups that are closed', async () => {
  const onMore = vi.fn();
  const groups = { of: ({ country }: Customer) => country, defaultOpen: nothing };
  const show = (count: number, more: 'loading' | 'ready'): React.ReactElement =>
    table({ rows: customers.slice(0, count), groups, more, onMore });
  const screen = await renderAgainIn(designs[0]!, show(1000, 'ready'));
  const names = slots('data-table-group').length;
  for (const count of [1100, 1200, 1300]) {
    // oxlint-disable-next-line no-await-in-loop -- One answer after the other.
    await screen.rerender(show(count, 'loading'));
    // oxlint-disable-next-line no-await-in-loop -- As above.
    await screen.rerender(show(count, 'ready'));
  }
  await settle();
  // This says nothing when a new country came.
  expect(slots('data-table-group')).toHaveLength(names);
  expect(onMore).toHaveBeenCalledOnce();
  await screen.getByRole('button', { name: 'Load more' }).click();
  expect(onMore).toHaveBeenCalledTimes(2);
});

test('keeps its rows, their fields and its place when it goes above 50 rows, and on paper', async () => {
  const detail = {
    renderDetail: ({ id }: Customer) => <input aria-label={id} />,
    defaultOpen: only(customers[20]!.id),
  };
  const show = (count: number): React.ReactElement => table({ rows: customers.slice(0, count), ...detail });
  const screen = await renderAgainIn(designs[0]!, show(45));
  const input = screen.getByRole('textbox').element() as HTMLInputElement;
  input.focus();
  await userEvent.keyboard('Hello');
  scroller().scrollTop = 400;
  await settle();
  const top = input.getBoundingClientRect().top;
  const isSame = (): void => {
    expect(input.isConnected).toBe(true);
    expect(input.value).toBe('Hello');
    expect(document.activeElement).toBe(input);
    expect(Math.abs(input.getBoundingClientRect().top - top)).toBeLessThanOrEqual(2);
  };
  await screen.rerender(show(200));
  await settle();
  isSame();
  expect(slots('table-row').length).toBeLessThan(70);
  window.dispatchEvent(new Event('beforeprint'));
  expect(slots('table-row')).toHaveLength(200);
  window.dispatchEvent(new Event('afterprint'));
  await expect.poll(() => slots('table-row').length).toBeLessThan(70);
  isSame();
  await screen.rerender(show(45));
  await settle();
  isSame();
}, 45_000);

test('keeps the words in a detail when its row gets another place', async () => {
  const [first, ...rest] = customers.slice(0, 31);
  const detail = { renderDetail: ({ id }: Customer) => <input aria-label={id} />, defaultOpen: only(rest[6]!.id) };
  const screen = await renderAgainIn(designs[0]!, table({ rows: rest, ...detail }));
  const input = screen.getByRole('textbox').element() as HTMLInputElement;
  input.focus();
  await userEvent.keyboard('Hello');
  for (const rows of [[first!, ...rest], rest.toReversed(), rest]) {
    // oxlint-disable-next-line no-await-in-loop -- One order after the other.
    await screen.rerender(table({ rows, ...detail }));
    expect(input.isConnected).toBe(true);
    expect(input.value).toBe('Hello');
  }
});

test('hears a key only when the app leaves it', async () => {
  const onKeyDown = vi.fn((event: React.KeyboardEvent) => {
    if (event.key === 'ArrowUp') event.preventDefault();
  });
  await renderIn(designs[0]!, table({ rows: customers.slice(0, 4), onKeyDown }));
  await pressTab();
  await pressTab();
  onKeyDown.mockClear();
  await userEvent.keyboard('{ArrowDown}{ArrowUp}');
  expect(focusedRow()).toBe('3');
  expect(onKeyDown).toHaveBeenCalledTimes(2);
});

/** A few people in three columns, of which one can be changed. */
const few = customers.slice(0, 4);
const editable = customerColumns.filter(({ id }) => ['name', 'contact', 'city'].includes(id));
const box = (index: number): HTMLElement => row(index)!.querySelector('[role="checkbox"]')!;
const contact = (index: number): HTMLElement => row(index)!.querySelector('[data-editable]')!;
const field = (): HTMLInputElement | null => document.querySelector('[data-slot="data-table-editor"] input');
const lastIds = (spy: { mock: { lastCall?: [IdSet] | undefined } }): string[] => [...spy.mock.lastCall![0].ids];

describe.each(designs)('Choosing in a DataTable in $id', (design) => {
  test('starts a range at the row with the focus, and goes on behind a row that nobody can choose', async () => {
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    const selectable = (one: Customer): boolean => one !== few[1];
    await renderIn(design, table({ rows: few, selectable, onSelectionChange }));
    await pressTab();
    await pressTab();
    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(onSelectionChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(lastIds(onSelectionChange)).toEqual([few[0]!.id, few[2]!.id]);
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}');
    expect(lastIds(onSelectionChange)).toEqual([few[0]!.id, few[2]!.id]);
    expect(row(1)!.querySelector('[role="checkbox"]')).toBeNull();
    expect(row(1)).not.toHaveAttribute('aria-selected');
  });

  test('keeps the whole range when it starts where nobody can choose: the name of a group', async () => {
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    await renderIn(design, table({ rows: few, selectable: true, groups: { of: () => 'All' }, onSelectionChange }));
    await pressTab();
    await pressTab();
    expect(focusedRow()).toBe('2');
    await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowDown}{ArrowDown}{/Shift}');
    expect(lastIds(onSelectionChange)).toEqual(few.slice(0, 3).map(idOf));
  });

  test('has all that show with Mod+A and the box above, and gives it up with Escape', async () => {
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    const screen = await renderIn(design, table({ rows: few, selectable: true, onSelectionChange }));
    await pressTab();
    await pressTab();
    await userEvent.keyboard('{Control>}a{/Control}');
    expect(lastIds(onSelectionChange)).toEqual(few.map(idOf));
    const all = screen.getByRole('checkbox', { name: 'Select all' });
    await expect.element(all).toBeChecked();
    await userEvent.keyboard('{Escape}');
    expect(lastIds(onSelectionChange)).toEqual([]);
    await all.click();
    expect(lastIds(onSelectionChange)).toEqual(few.map(idOf));
    box(0).click();
    await expect.element(all).toBePartiallyChecked();
  });

  test('presses on boxes: one, a range with Shift, and never the row', async () => {
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    const onRowPress = vi.fn();
    const screen = await renderIn(design, table({ rows: few, selectable: true, onSelectionChange, onRowPress }));
    await screen.getByRole('checkbox', { name: `Select ${few[0]!.name}` }).click();
    await userEvent.click(box(3), { modifiers: ['Shift'] });
    expect(lastIds(onSelectionChange)).toEqual(few.map(idOf));
    expect(row(3)).toHaveAttribute('aria-selected', 'true');
    expect(row(3)).toHaveAttribute('data-selected');
    expect(onRowPress).not.toHaveBeenCalled();
    await userEvent.click(row(3)!.querySelector('[data-label="City"]')!);
    expect(onRowPress).toHaveBeenCalledTimes(1);
  });

  test('begins a range again after the app gave up the choice', async () => {
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    const show = (selection: IdSet): React.ReactElement =>
      table({ rows: customers.slice(0, 12), selectable: true, selection, onSelectionChange });
    const ids = (...places: number[]): string[] => places.map((index) => customers[index]!.id);
    const screen = await renderAgainIn(design, show(nothing));
    for (const index of [0, 2, 8]) {
      box(index).click();
      // oxlint-disable-next-line no-await-in-loop -- One press after the other.
      await screen.rerender(show(onSelectionChange.mock.lastCall![0]));
    }
    expect(lastIds(onSelectionChange)).toEqual(ids(0, 2, 8));
    await screen.rerender(show(nothing));
    await userEvent.click(box(10), { modifiers: ['Shift'] });
    expect(lastIds(onSelectionChange)).toEqual(ids(8, 9, 10));
    // A smaller range still gives back what the larger one took, also when the app makes a new object each time.
    await screen.rerender(show(only(...ids(8, 9, 10))));
    await userEvent.click(box(9), { modifiers: ['Shift'] });
    expect(lastIds(onSelectionChange)).toEqual(ids(8, 9));
  });

  test('has a menu for the row under the pointer and for the one with the focus', async () => {
    const onBlock = vi.fn();
    const rowMenu = (one: Customer): React.ReactNode => <MenuItem onClick={() => onBlock(one.id)}>Block</MenuItem>;
    await renderIn(design, table({ rows: few, rowMenu, onRowPress: () => undefined }));
    await userEvent.click(row(2)!.querySelector('[data-label="City"]')!, { button: 'right' });
    const item = page.getByRole('menuitem', { name: 'Block' });
    await expect.element(item).toBeVisible();
    expect(row(2)).toHaveAttribute('data-popup-open');
    // It is still a table, for the looks and for who hears it.
    expect(slot('table-grid')).toHaveAttribute('role', 'grid');
    await item.click();
    expect(onBlock).toHaveBeenLastCalledWith(few[2]!.id);
    await expect.poll(() => row(2)!.hasAttribute('data-popup-open')).toBe(false);
    // The menu gives the focus back when it is gone, and only then the keys of people go on.
    await expect.poll(() => slots('menu').length).toBe(0);
    await expect.poll(() => document.activeElement).toBe(row(2));
    // The key for a menu gives the same event, on what has the focus.
    row(1)!.focus();
    const { left, top } = row(1)!.getBoundingClientRect();
    const event = { bubbles: true, cancelable: true, button: 2, clientX: left + 9, clientY: top + 9 };
    row(1)!.dispatchEvent(new MouseEvent('contextmenu', event));
    await item.click();
    expect(onBlock).toHaveBeenLastCalledWith(few[1]!.id);
    await expect.poll(() => document.activeElement).toBe(row(1));
    // Above the rows the browser has its own menu.
    expect(slot('table-head').dispatchEvent(new MouseEvent('contextmenu', event))).toBe(true);
  });
});

describe.each(designs)('Changing a cell of a DataTable in $id', (design) => {
  test('saves once with Enter, and not at all with Escape or without a change', async () => {
    const onCellEdit = vi.fn();
    await renderIn(design, table({ rows: few, columns: editable, onCellEdit, onRowPress: () => undefined }));
    await userEvent.dblClick(contact(0));
    expect(field()!.value).toBe(few[0]!.contact);
    // All of it is chosen, so that people can type at once.
    await userEvent.keyboard('Nobody{Enter}');
    expect(onCellEdit.mock.calls).toEqual([[few[0], 'contact', 'Nobody']]);
    expect(field()).toBeNull();
    expect(document.activeElement).toBe(contact(0));
    await userEvent.keyboard('{F2}Someone{Escape}');
    expect(field()).toBeNull();
    await userEvent.keyboard('{F2}{Enter}');
    expect(field()).toBeNull();
    expect(onCellEdit).toHaveBeenCalledTimes(1);
  });

  test('saves when people go elsewhere, and does not ask again for a value that was refused', async () => {
    const onCellEdit = vi.fn(() => 'Not a person');
    await renderIn(design, table({ rows: few, columns: editable, onCellEdit }));
    await userEvent.dblClick(contact(0));
    await userEvent.keyboard('Nobody');
    row(2)!.focus();
    await expect.element(page.getByRole('alert')).toHaveTextContent('Not saved: Not a person');
    expect(document.activeElement).toBe(row(2));
    expect(field()).toHaveAttribute('aria-invalid', 'true');
    expect(field()).toHaveAccessibleDescription('Not saved: Not a person');
    field()!.focus();
    row(2)!.focus();
    expect(onCellEdit).toHaveBeenCalledTimes(1);
    // Two presses in the field choose a word, and are no new start.
    await userEvent.dblClick(field()!);
    expect(field()!.value).toBe('Nobody');
    await expect.element(page.getByRole('alert')).toBeInTheDocument();
    // On the cell Enter goes into the field that is open.
    contact(0).focus();
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(field());
    expect(field()!.value).toBe('Nobody');
  });

  test('keeps what people type when rows come in above', async () => {
    const onCellEdit = vi.fn();
    const props = { columns: editable, onCellEdit };
    const screen = await renderAgainIn(design, table({ ...props, rows: customers.slice(100, 300) }));
    await userEvent.dblClick(contact(2));
    await userEvent.keyboard('Nob');
    const before = field();
    await screen.rerender(table({ ...props, rows: customers.slice(97, 300) }));
    // It is another field, or this test says nothing.
    expect(field()).not.toBe(before);
    expect(field()!.value).toBe('Nob');
    expect(document.activeElement).toBe(field());
    await userEvent.keyboard('ody{Enter}');
    expect(onCellEdit.mock.calls).toEqual([[customers[102], 'contact', 'Nobody']]);
  });
});

test('waits for a server, and an answer about another cell changes nothing', async () => {
  const answers: ((problem: string | undefined) => void)[] = [];
  const onCellEdit = vi.fn(
    () => new Promise<string | undefined>((resolve) => answers.push(resolve)) as Promise<string>,
  );
  await renderIn(designs[0]!, table({ rows: few, columns: editable, onCellEdit }));
  await userEvent.dblClick(contact(0));
  await userEvent.keyboard('Nobody{Enter}');
  expect(slot('data-table-editor')).toHaveAttribute('data-loading');
  expect(field()!.readOnly).toBe(true);
  await userEvent.dblClick(contact(1));
  await userEvent.keyboard('Som');
  answers[0]!('Too late');
  await settle();
  expect(page.getByRole('alert').elements()).toHaveLength(0);
  expect(field()!.value).toBe('Som');
  await userEvent.keyboard('{Enter}');
  answers[1]!('Not a person');
  await expect.element(page.getByRole('alert')).toHaveTextContent('Not saved: Not a person');
  expect(field()!.value).toBe('Som');
  expect(onCellEdit).toHaveBeenCalledTimes(2);
});

test('asks once while an answer is on its way, and still shows a refusal after Escape', async () => {
  let answer: ((problem: string) => void) | undefined;
  const onCellEdit = vi.fn(() => new Promise<string>((resolve) => (answer = resolve)));
  await renderIn(designs[0]!, table({ rows: few, columns: editable, onCellEdit }));
  await userEvent.dblClick(contact(0));
  await userEvent.keyboard('Nobody{Enter}{Enter}{Enter}{Escape}');
  expect(onCellEdit).toHaveBeenCalledOnce();
  expect(slot('data-table-editor')).toHaveAttribute('data-loading');
  answer!('Not a person');
  await expect.element(page.getByRole('alert')).toHaveTextContent('Not saved: Not a person');
  await userEvent.keyboard('{Escape}');
  expect(field()).toBeNull();
});

test('looks at a value first, and takes a field of the app with all that it needs', async () => {
  const onCellEdit = vi.fn();
  const seen: CellFieldProps<Customer>[] = [];
  const own: readonly DataTableColumn<Customer>[] = editable.map((column) => ({
    ...column,
    ...(column.id === 'contact' && {
      edit: {
        value: ({ contact: name }: Customer) => name,
        check: (value: string) => (value === 'x' ? 'Too short' : undefined),
        field: (props: CellFieldProps<Customer>) => {
          seen.push(props);
          return (
            <>
              <button type="button" onClick={() => props.save('x')}>
                {props.value}
              </button>
              <button type="button" onClick={() => props.save('Xavier')}>
                Good
              </button>
              <button type="button" onClick={props.cancel}>
                Stop
              </button>
            </>
          );
        },
      },
    }),
  }));
  const screen = await renderIn(designs[0]!, table({ rows: few, columns: own, onCellEdit }));
  await userEvent.dblClick(contact(0));
  await screen.getByRole('button', { name: few[0]!.contact }).click();
  expect(onCellEdit).not.toHaveBeenCalled();
  await expect.element(page.getByRole('alert')).toHaveTextContent('Not saved: Too short');
  expect(seen.at(-1)).toMatchObject({ row: few[0], label: 'Contact', value: 'x', problem: 'Too short' });
  await screen.getByRole('button', { name: 'Good' }).click();
  expect(onCellEdit).toHaveBeenLastCalledWith(few[0], 'contact', 'Xavier');
  await userEvent.dblClick(contact(0));
  await screen.getByRole('button', { name: 'Stop' }).click();
  expect(slots('data-table-editor')).toHaveLength(0);
});

test('passes on what the app gives, to the part that it is about', async () => {
  const ref = React.createRef<HTMLDivElement>();
  await renderIn(
    designs[0]!,
    table({
      rows: few,
      fill: false,
      ref,
      id: 'customers',
      className: 'mine',
      style: { opacity: 0.5 },
      'aria-describedby': 'help',
      sort: { column: 'name', direction: 'descending' },
      sortRows: false,
      current: few[1]!.id,
      rowHeight: 'xl',
      lines: 'grid',
      narrow: 'table',
      total: 900,
      loading: true,
      rowHref: ({ id }) => `/customers/${id}`,
      rowStatus: ({ id }) => (id === few[2]!.id ? { tone: 'danger', struck: 'Has left' } : undefined),
    }),
  );
  const root = slot('data-table');
  expect(ref.current).toBe(root);
  expect(root).toHaveAttribute('id', 'customers');
  expect(root).toHaveClass('mine');
  expect(root.style.opacity).toBe('0.5');
  expect(root.dataset).toMatchObject({ lines: 'grid', loading: '' });
  expect(root).not.toHaveAttribute('data-fill');
  expect(root).not.toHaveAttribute('aria-describedby');
  expect(scroller().dataset).toMatchObject({ rowHeight: 'xl', narrow: 'table' });
  const grid = slot('table-grid');
  expect(grid).toHaveAttribute('aria-describedby', 'help');
  expect(grid).toHaveAttribute('aria-rowcount', '901');
  expect(grid).toHaveAttribute('aria-busy', 'true');
  // The server has put them in order.
  expect(slots('table-link').map((link) => link.getAttribute('href'))).toEqual(few.map(({ id }) => `/customers/${id}`));
  expect(slots('table-head-cell')[0]).toHaveAttribute('aria-sort', 'descending');
  expect(row(1)).toHaveAttribute('aria-current', 'true');
  expect(row(2)!.dataset).toMatchObject({ tone: 'danger', struck: '' });
  expect(row(2)!.querySelector('th')!.textContent).toContain('Has left');
  expect(said()).toBe('Loading');
});

test('is a link everywhere in a row, also with Ctrl, and the app can stop it', async () => {
  const open = vi.spyOn(window, 'open').mockReturnValue(null);
  onTestFinished(() => open.mockRestore());
  const onRowPress = vi.fn((_: Customer, event: React.MouseEvent) => event.preventDefault());
  const props = { rows: few, rowHref: ({ id }: Customer) => `#${id}` };
  const screen = await renderAgainIn(designs[0]!, table({ ...props, onRowPress }));
  const city = (): Element => row(1)!.querySelector('[data-label="City"]')!;
  await userEvent.click(city());
  await userEvent.click(city(), { modifiers: ['ControlOrMeta'] });
  expect(onRowPress.mock.calls.map(([one]) => one)).toEqual([few[1], few[1]]);
  expect(open).not.toHaveBeenCalled();
  expect(location.hash).toBe('');
  await screen.rerender(table(props));
  await userEvent.click(city(), { modifiers: ['ControlOrMeta'] });
  await userEvent.click(city(), { button: 'middle' });
  expect(open.mock.calls.map(([address]) => new URL(String(address)).hash)).toEqual([
    `#${few[1]!.id}`,
    `#${few[1]!.id}`,
  ]);
});

test('a press with Ctrl or Command chooses a row, and does not open it', async () => {
  const onRowPress = vi.fn();
  const open = vi.spyOn(window, 'open').mockReturnValue(null);
  onTestFinished(() => open.mockRestore());
  const props = { rows: few, onRowPress, selectable: ({ id }: Customer) => id !== few[2]!.id };
  const screen = await renderAgainIn(designs[0]!, table(props));
  const city = (index: number): Element => row(index)!.querySelector('[data-label="City"]')!;
  const press = (target: Element, ...modifiers: ('ControlOrMeta' | 'Shift')[]): Promise<void> =>
    userEvent.click(target, { modifiers });
  const chosen = (): boolean[] => [0, 1, 2].map((index) => row(index)!.getAttribute('aria-selected') === 'true');
  await press(city(0), 'ControlOrMeta');
  await press(row(1)!.querySelector('[data-slot="table-link"]')!, 'ControlOrMeta');
  expect(chosen()).toEqual([true, true, false]);
  await press(city(0), 'ControlOrMeta');
  expect(chosen()).toEqual([false, true, false]);
  expect(onRowPress).not.toHaveBeenCalled();
  await press(city(0));
  expect(onRowPress).toHaveBeenCalledTimes(1);
  expect(chosen()).toEqual([false, true, false]);
  // A link keeps what a browser does with it.
  await screen.rerender(table({ ...props, rowHref: ({ id }) => `#${id}` }));
  await press(city(0), 'ControlOrMeta');
  expect(open).toHaveBeenCalledTimes(1);
  expect(chosen()).toEqual([false, true, false]);
});

test('opens a row from the cell with the focus, and not from a cell that people can change', async () => {
  const onRowPress = vi.fn();
  await renderIn(designs[0]!, table({ rows: few, onRowPress, onCellEdit: vi.fn() }));
  const cell = (selector: string): HTMLElement => row(1)!.querySelector<HTMLElement>(selector)!;
  const target = cell('[data-editable]');
  await userEvent.click(target);
  expect(onRowPress).not.toHaveBeenCalled();
  await expect.poll(() => document.activeElement).toBe(target);
  // The keys go to the cell before or behind it, and then it takes the focus too.
  await userEvent.keyboard('{ArrowLeft}');
  const other = document.activeElement as HTMLElement;
  expect(other).toHaveAttribute('data-slot', 'table-cell');
  expect(other).not.toBe(target);
  await userEvent.click(other, { position: { x: 2, y: 2 } });
  expect(onRowPress).toHaveBeenCalledTimes(1);
});

test('says why there are no rows, and has their place while they come', async () => {
  const screen = await renderAgainIn(designs[0]!, table({ rows: [], loading: true, selectable: true }));
  expect(slots('skeleton').length).toBeGreaterThan(8);
  await screen.rerender(table({ rows: [], empty: 'Nobody has these filters', selectable: true }));
  expect(slot('table-empty').textContent).toBe('Nobody has these filters');
  expect(slot('data-table')).toHaveAttribute('data-empty');
  await expect.element(screen.getByRole('checkbox', { name: 'Select all' })).not.toBeChecked();
});

test('has open rows and groups as the app says, and tells what people want', async () => {
  const onOpenChange = vi.fn<(open: IdSet) => void>();
  const onGroups = vi.fn<(open: IdSet) => void>();
  const groups = {
    of: ({ id }: Customer) => (id === few[0]!.id ? 'north' : 'south'),
    label: (group: string, rows: readonly Customer[]) => `${group} has ${rows.length}`,
    open: only('south'),
    onOpenChange: onGroups,
  };
  await renderIn(
    designs[0]!,
    table({ rows: few, columns: editable, groups, open: only(few[1]!.id), onOpenChange, renderDetail: () => 'Facts' }),
  );
  expect(slots('data-table-group-name').map((name) => name.textContent)).toEqual(['north has 1', 'south has 3']);
  expect(slots('data-table-detail')).toHaveLength(1);
  await page.getByRole('button', { name: 'Show more north has 1' }).click();
  expect([...onGroups.mock.lastCall![0].ids].toSorted()).toEqual(['north', 'south']);
  await page.getByRole('button', { name: `Show more ${few[1]!.name}` }).click();
  expect([...onOpenChange.mock.lastCall![0].ids]).toEqual([]);
  // The app did not listen.
  expect(slots('data-table-detail')).toHaveLength(1);
});

test('has all rows on paper, up to what a browser can draw', async () => {
  const some = customers.slice(0, 300);
  const screen = await renderAgainIn(designs[0]!, table({ rows: some }));
  expect(slots('table-row').length).toBeLessThan(60);
  window.dispatchEvent(new Event('beforeprint'));
  // At once: the browser does not wait.
  expect(slots('table-row')).toHaveLength(300);
  window.dispatchEvent(new Event('afterprint'));
  await expect.poll(() => slots('table-row').length).toBeLessThan(60);
  await screen.rerender(table());
  window.dispatchEvent(new Event('beforeprint'));
  expect(slots('table-row').length).toBeLessThan(60);
  window.dispatchEvent(new Event('afterprint'));
});

/*
 * All cells inherit where the columns begin that stay. Set after the rows are measured, it makes the browser do the styles of
 * the whole table a second time: that was a third of the time that the page Files took to show its list.
 */
test('knows where its columns stand before it measures its rows', async () => {
  const second = (): string => slot('data-table').style.getPropertyValue('--ui-frozen-1');
  const seen: string[] = [];
  function Seen(): null {
    React.useLayoutEffect(() => {
      seen.push(second());
    }, []);
    return null;
  }
  const columns: DataTableColumn<Customer>[] = [
    { id: 'name', header: 'Customer', cell: ({ name }) => [name, <Seen key="seen" />] },
    { id: 'city', header: 'City', cell: ({ city }) => city },
  ];
  const screen = await renderAgainIn(designs[0]!, table({ rows: few.slice(0, 1), columns }));
  await settle();
  const before = second();
  seen.length = 0;
  await screen.rerender(table({ rows: few, columns, selectable: true }));
  await expect.poll(second).not.toBe(before);
  expect(seen.length).toBeGreaterThan(0);
  expect(new Set(seen)).toEqual(new Set([second()]));
});

test.each(packagedDesigns)('comes from a server without a style that a strict policy blocks in $id', async (design) => {
  const app = <DesignProvider design={design}>{table({ selectable: true, rowHeight: 'md' })}</DesignProvider>;
  const container = document.createElement('div');
  document.body.prepend(container);
  onTestFinished(() => container.remove());
  container.innerHTML = renderToString(app);
  // An `input` is the hidden one of a box, which `structure.css` hides too.
  const made = container.querySelector<HTMLElement>('[data-slot="data-table"]')!;
  expect(made).not.toHaveAttribute('style');
  expect(made.querySelectorAll('[style]:not(input)')).toHaveLength(0);
  expect(slots('table-row')).toHaveLength(24);
  const first = row(0);
  const root = await hydrate(container, app);
  onTestFinished(() => root.unmount());
  await expect.poll(() => made.style.getPropertyValue('--ui-frozen-1')).toBe('44px');
  // The same row, not a new one.
  expect(row(0)).toBe(first);
  expect(takeConsoleMessages()).toEqual([]);
});
