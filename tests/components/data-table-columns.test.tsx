import { everything, StatusIcon } from '@helico-tech/ui';
import { DataTable, type ColumnState, type DataTableColumn, type DataTableProps } from '@helico-tech/ui/table';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { isInSight, pressTab, renderAgainIn, renderIn, settle, settleSize, slot, slots } from '../support/render';

interface Person {
  name: string;
  city: string;
  plan: string;
  cars: number;
}
const people: readonly Person[] = [
  { name: 'Anker', city: 'Sundholm', plan: 'Season', cars: 4 },
  { name: 'Bries', city: 'Marsk', plan: 'Freight', cars: 12 },
  { name: 'Duin', city: 'Veldhaven', plan: 'Island', cars: 7 },
];
const text = (id: 'city' | 'name' | 'plan', header: string, more = {}): DataTableColumn<Person> => ({
  id,
  header,
  size: 160,
  cell: (person) => person[id],
  sortBy: (person) => person[id],
  ...more,
});
const columns: readonly DataTableColumn<Person>[] = [
  text('name', 'Customer', { rowHeader: true }),
  text('city', 'City'),
  { ...text('plan', 'Plan'), sortBy: undefined },
  { id: 'cars', header: 'Cars', size: 120, align: 'end', cell: ({ cars }) => cars, footer: (rows) => rows.length },
];
/** More than there is room for. */
const many: readonly DataTableColumn<Person>[] = [
  ...columns,
  ...['Terminal', 'Route', 'Manager', 'Invoice', 'Country', 'Score'].map((header) => ({
    id: header.toLowerCase(),
    header,
    size: 160,
    cell: ({ name }: Person) => `${header} of ${name}`,
  })),
];
const inBox = (props: Partial<DataTableProps<Person>> = {}, width = 700): React.ReactElement => (
  <div style={{ width }}>
    <DataTable label="Customers" columns={columns} rows={people} getRowId={({ name }) => name} {...props} />
  </div>
);
const heads = (): HTMLElement[] => slots('table-head-cell');
const names = (): string[] => heads().map((cell) => cell.textContent);
const head = (name: string): HTMLElement => heads().find((cell) => cell.textContent === name)!;
const widthOf = (name: string): number => Math.round(head(name).getBoundingClientRect().width);
const said = (): string => [...document.querySelectorAll('[role="status"]')].map((one) => one.textContent).join('');
const menuOf = (name: string) => page.getByRole('button', { name: `Options for ${name}` });
const choose = async (name: string, item: string): Promise<void> => {
  await menuOf(name).click();
  await page.getByRole('menuitem', { name: item, exact: true }).click();
};

describe.each(designs)('Columns of a DataTable in $id', (design) => {
  test('go to another place when people drag their name, and say where', async () => {
    const onColumnStateChange = vi.fn<(state: ColumnState) => void>();
    const onSortChange = vi.fn();
    const screen = await renderIn(design, inBox({ onColumnStateChange, onSortChange }));
    // A column that sorts has a button for a name, and the other one only words.
    // At the end of the head, and not on something in it: a design may put the menu of a number before its name.
    await screen
      .getByRole('button', { name: 'City', exact: true })
      .dropTo(page.elementLocator(head('Cars')), { targetPosition: { x: widthOf('Cars') - 12, y: 8 } });
    expect(names()).toEqual(['Customer', 'Plan', 'Cars', 'City']);
    expect(onColumnStateChange).toHaveBeenLastCalledWith({ order: ['name', 'plan', 'cars', 'city'] });
    expect(said()).toBe('City: place 4 of 4');
    await screen
      .getByText('Plan', { exact: true })
      .dropTo(page.elementLocator(head('Customer')), { targetPosition: { x: 4, y: 8 } });
    expect(names()).toEqual(['Plan', 'Customer', 'Cars', 'City']);
    // A drag is no press.
    expect(onSortChange).not.toHaveBeenCalled();
    expect(slots('table-head-cell').some((cell) => cell.matches('[data-dragging], [data-target]'))).toBe(false);
  });

  test('show while people drag which one it is, and on which side of another one it lands', async () => {
    await renderIn(design, inBox(), { direction: 'rtl' });
    const from = head('City').querySelector('button')!.getBoundingClientRect();
    const to = head('Cars').getBoundingClientRect();
    const data = new DataTransfer();
    const send = (type: string, target: Element, x: number, y: number): void => {
      target.dispatchEvent(
        new DragEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: data }),
      );
    };
    const start = [from.left + from.width / 2, from.top + from.height / 2] as const;
    send('dragstart', head('City'), ...start);
    await expect.poll(() => head('City').hasAttribute('data-dragging')).toBe(true);
    const near = [to.left + 6, to.top + to.height / 2] as const;
    send('dragenter', head('Cars'), ...near);
    send('dragover', head('Cars'), ...near);
    // From right to left its left side is behind it.
    await expect.poll(() => head('Cars').getAttribute('data-edge')).toBe('after');
    expect(head('Cars')).toHaveAttribute('data-target');
    send('drop', head('Cars'), ...near);
    await expect.poll(names).toEqual(['Customer', 'Plan', 'Cars', 'City']);
  });

  test('do everything with the keyboard, in the menu behind the name', async () => {
    const onColumnStateChange = vi.fn<(state: ColumnState) => void>();
    await renderIn(design, inBox({ onColumnStateChange }));
    await pressTab();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(document.activeElement).toBe(menuOf('City').element());
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('menuitem', { name: 'Move back' })).toBeVisible();
    await page.getByRole('menuitem', { name: 'Move forward' }).click();
    expect(names()).toEqual(['Customer', 'Plan', 'City', 'Cars']);
    expect(said()).toBe('City: place 3 of 4');
    await expect.element(menuOf('City')).toHaveFocus();

    const before = widthOf('City');
    await choose('City', 'Wider');
    await expect.poll(() => widthOf('City')).toBe(before + 32);
    expect(onColumnStateChange.mock.lastCall![0].sizes).toEqual({ city: before + 32 });
    await choose('City', 'Narrower');
    await expect.poll(() => widthOf('City')).toBe(before);
    await menuOf('Customer').click();
    // Without its name nobody knows what a row is.
    await expect.element(page.getByRole('menuitem', { name: 'Hide' })).toHaveAttribute('aria-disabled', 'true');
    await expect.element(page.getByRole('menuitem', { name: 'Move back' })).toHaveAttribute('aria-disabled', 'true');
  });

  test('sort from the menu too, and say so', async () => {
    const onSortChange = vi.fn();
    await renderIn(design, inBox({ onSortChange }));
    await choose('City', 'Sort descending');
    expect(onSortChange).toHaveBeenLastCalledWith({ column: 'city', direction: 'descending' });
    expect(head('City')).toHaveAttribute('aria-sort', 'descending');
    expect(slots('table-link')).toHaveLength(0);
    expect(slots('table-row')[0]!.textContent).toContain('Duin');
    await menuOf('Plan').click();
    await expect.element(page.getByRole('menuitem', { name: 'Hide' })).toBeVisible();
    expect(page.getByRole('menuitem', { name: 'Sort ascending' }).elements()).toHaveLength(0);
  });

  test('leave the focus on the next menu when people hide one', async () => {
    const onColumnStateChange = vi.fn<(state: ColumnState) => void>();
    await renderIn(design, inBox({ onColumnStateChange }));
    await choose('City', 'Hide');
    expect(names()).toEqual(['Customer', 'Plan', 'Cars']);
    expect(onColumnStateChange).toHaveBeenLastCalledWith({ hidden: ['city'] });
    await expect.element(menuOf('Plan')).toHaveFocus();
    await settle();
    await expect.element(menuOf('Plan')).toHaveFocus();
    await choose('Cars', 'Hide');
    await expect.element(menuOf('Plan')).toHaveFocus();
  });

  test.each(['ltr', 'rtl'] as const)('get another size when people drag their edge, %s', async (direction) => {
    await renderIn(design, inBox({ columns: many }), { direction });
    const edge = head('City').querySelector<HTMLElement>('[data-slot="data-table-resizer"]')!;
    const start = widthOf('City');
    const drag = async (by: number): Promise<void> => {
      const { left, top, width, height } = edge.getBoundingClientRect();
      // Not the head: from right to left it goes on to the left when a column gets wider.
      const target = slot('table');
      const box = target.getBoundingClientRect();
      const at = { x: left + width / 2 - box.left, y: top + height / 2 - box.top };
      await userEvent.pointer([
        { target, coords: at, keys: '[MouseLeft>]' },
        { target, coords: { x: at.x + by, y: at.y } },
        { keys: '[/MouseLeft]' },
      ]);
    };
    await drag(direction === 'ltr' ? 40 : -40);
    await expect.poll(() => widthOf('City')).toBe(start + 40);
    // The size of a cell below it, too.
    expect(Math.round(slots('table-cell')[1]!.getBoundingClientRect().width)).toBe(start + 40);
    expect(names()).toEqual(many.map(({ header }) => header));
    await userEvent.dblClick(edge);
    await expect.poll(() => widthOf('City')).toBe(start);
  });

  test('stay in view up to where people say, and the keys do not go below them', async () => {
    const onColumnStateChange = vi.fn<(state: ColumnState) => void>();
    await renderIn(design, inBox({ columns: many, selectable: true, onColumnStateChange }));
    const scroller = slot('table');
    await choose('City', 'Keep in view');
    expect(onColumnStateChange).toHaveBeenLastCalledWith({ frozen: 'city' });
    expect(head('City')).toHaveAttribute('data-frozen', 'edge');
    expect(head('Customer')).toHaveAttribute('data-frozen', 'inner');
    scroller.scrollLeft = 400;
    await expect.poll(() => slot('data-table').hasAttribute('data-shifted')).toBe(true);
    const start = scroller.getBoundingClientRect().left;
    const left = (name: string): number => Math.round(head(name).getBoundingClientRect().left - start);
    expect([left('Customer'), left('City')]).toEqual([44, 204]);
    // Back with the arrows: each cell comes out from below the columns that stay.
    slots('table-row')[0]!.focus();
    await userEvent.keyboard('{ArrowRight}{End}');
    for (let step = 0; step < 7; step += 1) {
      // oxlint-disable-next-line no-await-in-loop -- One key after the other.
      await userEvent.keyboard('{ArrowLeft}');
      expect(isInSight(document.activeElement!), document.activeElement!.textContent).toBe(true);
    }
    // On a cell that stays nothing moves.
    scroller.scrollLeft = 300;
    const customer = head('Customer').querySelector('button')!;
    const next = head('Customer').querySelectorAll('button')[1]!;
    customer.focus({ preventScroll: true });
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(next);
    expect(scroller.scrollLeft).toBe(300);
    await choose('City', 'Do not keep in view');
    expect(heads().filter((cell) => cell.dataset['frozen'])).toHaveLength(0);
  });

  test('have a name of any length, and always their menu', async () => {
    const long = 'Umsatzsteueridentifikationsnummer';
    const own = [
      ...columns.slice(0, 1),
      text('city', long, { size: 110 }),
      text('plan', long, { size: 110, sortBy: undefined }),
    ];
    await renderIn(design, inBox({ columns: own }));
    for (const cell of heads().slice(1)) {
      const menu = cell.querySelector('[data-slot="data-table-menu"]')!.getBoundingClientRect();
      const box = cell.getBoundingClientRect();
      expect(menu.width).toBeGreaterThanOrEqual(24);
      expect(menu.right).toBeLessThanOrEqual(box.right);
      expect(menu.left).toBeGreaterThanOrEqual(box.left);
    }
  });

  test('cut a long name off at its end, also in a branch, and never to three points alone', async () => {
    const long = 'Østergaard Sand Bageri Skarholm Donaudampfschifffahrt';
    const rows = people.map((person, index) => ({ ...person, name: `${index} ${long}` }));
    await renderIn(
      design,
      inBox({
        rows: rows.slice(0, 1),
        onRowPress: () => undefined,
        getChildren: ({ name }) => ({ 0: rows.slice(1, 2), 1: rows.slice(2) })[name.charAt(0)],
        defaultOpen: everything,
      }),
    );
    expect(slots('table-link')).toHaveLength(3);
    for (const link of slots('table-link')) {
      const [inner, outer] = [link, link.closest('td, th')!].map((one) => one.getBoundingClientRect());
      // It has the points in itself, because the browser takes all of a button away that does not fit in the cell.
      expect(link.scrollWidth).toBeGreaterThan(link.clientWidth);
      expect(link.clientWidth).toBeGreaterThan(30);
      expect(inner!.right).toBeLessThanOrEqual(outer!.right);
    }
  });

  test('end a status that is too long with a sign that there is more', async () => {
    const words = 'Zahlungserinnerung offen';
    const own = [
      columns[0]!,
      text('plan', 'Status', { size: 120, cell: () => <StatusIcon status="late">{words}</StatusIcon> }),
      columns[1]!,
    ];
    await renderIn(design, inBox({ columns: own }));
    const label = slots('status-icon-label')[0]!;
    const cell = label.closest('td')!.getBoundingClientRect();
    expect(label.textContent).toBe(words);
    expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    expect(getComputedStyle(label).textOverflow).toBe('ellipsis');
    expect(getComputedStyle(label).overflowX).not.toBe('visible');
    expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(cell.right);
  });

  test('have one button for the order of blocks, in one line', async () => {
    const onSortChange = vi.fn();
    const screen = await renderIn(design, inBox({ columns: many, defaultSort: null, onSortChange }, 340));
    await expect.poll(() => slots('table-sort')).toHaveLength(1);
    const [button] = slots('table-sort');
    expect(slot('table-head').getBoundingClientRect().height).toBeLessThan(button!.getBoundingClientRect().height + 30);
    // Each column keeps its own name, for people who hear the value below it.
    await expect.element(screen.getByRole('columnheader', { name: 'Customer', exact: true })).toBeInTheDocument();
    await userEvent.click(button!);
    await screen.getByRole('menuitemradio', { name: 'City' }).click();
    expect(onSortChange).toHaveBeenLastCalledWith({ column: 'city', direction: 'ascending' });
    expect(button!.textContent).toBe('Order by: City');
    await userEvent.click(button!);
    await screen.getByRole('menuitem', { name: 'Sort descending' }).click();
    expect(onSortChange).toHaveBeenLastCalledWith({ column: 'city', direction: 'descending' });
    await expect.element(screen.getByRole('columnheader', { name: 'City' })).toHaveAttribute('aria-sort', 'descending');
  });

  test('become lines of a block on a phone, without the ones that say so', async () => {
    const long = 'Donaudampfschifffahrtsgesellschaft Veldhaven';
    const own: readonly DataTableColumn<Person>[] = [
      columns[0]!,
      text('city', 'Umsatzsteueridentifikationsnummer'),
      { ...columns[2]!, hideInBlocks: true },
      { ...columns[3]!, hideInBlocks: true },
    ];
    const rows = [{ ...people[0]!, name: long, city: long }, ...people];
    const screen = await renderAgainIn(design, inBox({ columns: own, rows, selectable: true }, 320));
    await expect.poll(() => slots('table-row')[0]!.querySelectorAll('[data-label]').length).toBe(1);
    const inside = slot('table');
    expect(inside.scrollWidth).toBeLessThanOrEqual(inside.clientWidth + 1);
    expect(slots('data-table-menu').some((menu) => menu.checkVisibility())).toBe(false);
    for (const cell of slots('table-cell').filter(({ textContent }) => textContent))
      expect(cell.scrollWidth).toBeLessThanOrEqual(cell.clientWidth + 1);
    // Of a name of one word nothing is cut or broken off, also beside its arrow.
    const word = slots('table-sort')[0]!.firstElementChild!;
    expect(word.scrollWidth).toBeLessThanOrEqual(word.clientWidth);
    expect(word.getClientRects()).toHaveLength(1);
    expect(word.getBoundingClientRect().height).toBeLessThan(1.8 * Number.parseFloat(getComputedStyle(word).fontSize));
    // Nobody drags a name there.
    expect(heads().some((cell) => cell.draggable)).toBe(false);
    await screen.rerender(inBox({ columns: own, rows, narrow: 'table' }, 320));
    await expect.poll(() => heads().length).toBe(4);
    expect(inside.scrollWidth).toBeGreaterThan(inside.clientWidth);
    expect(slots('data-table-menu')[0]!.checkVisibility()).toBe(true);
    expect(heads().filter((cell) => cell.dataset['frozen'])).toHaveLength(1);
  });

  test('are what the app says, when the app keeps them', async () => {
    const onColumnStateChange = vi.fn<(state: ColumnState) => void>();
    const columnState: ColumnState = { order: ['cars', 'gone', 'name'], hidden: ['plan'], sizes: { cars: 200 } };
    const screen = await renderAgainIn(design, inBox({ columnState, onColumnStateChange }));
    expect(names()).toEqual(['Cars', 'Customer', 'City']);
    expect(widthOf('Cars')).toBe(200);
    expect(onColumnStateChange).not.toHaveBeenCalled();
    await choose('City', 'Hide');
    expect(onColumnStateChange).toHaveBeenLastCalledWith({ ...columnState, hidden: ['plan', 'city'] });
    // The app said no, so nothing went away.
    expect(names()).toEqual(['Cars', 'Customer', 'City']);
    await expect.element(menuOf('City')).toHaveFocus();
    await screen.rerender(inBox({ columnState: {}, onColumnStateChange }));
    expect(names()).toEqual(['Customer', 'City', 'Plan', 'Cars']);
  });
});

test('a column has a largest size, and says in its menu that it is there', async () => {
  const onColumnStateChange = vi.fn();
  const own = (city: number): React.ReactElement => inBox({ columnState: { sizes: { city } }, onColumnStateChange });
  const screen = await renderAgainIn(designs[0]!, own(959));
  await choose('City', 'Wider');
  expect(onColumnStateChange).toHaveBeenLastCalledWith({ sizes: { city: 960 } });
  await screen.rerender(own(960));
  await menuOf('City').click();
  await expect.element(page.getByRole('menuitem', { name: 'Wider' })).toHaveAttribute('aria-disabled', 'true');
  await expect.element(page.getByRole('menuitem', { name: 'Narrower' })).not.toHaveAttribute('aria-disabled', 'true');
});

test('people can also make the column smaller that takes the room that is left', async () => {
  await renderIn(designs[0]!, inBox({}, 800));
  await settleSize();
  const before = widthOf('Customer');
  expect(before).toBeGreaterThan(160);
  await choose('Customer', 'Narrower');
  await expect.poll(() => widthOf('Customer')).toBe(before - 32);
});

test('a hidden column gives its place among those that stay to the one before it', async () => {
  const columnState: ColumnState = { frozen: 'plan', hidden: ['plan'] };
  await renderIn(designs[0]!, inBox({ columns: many, columnState }, 900));
  await expect.poll(() => heads().filter((cell) => cell.dataset['frozen']).length).toBe(2);
});

/** What stays in view lies on the rest of the table. Without a ground of its own people read two texts at once. */
describe.each(packagedDesigns)('What stays in view in a DataTable in $id', (design) => {
  test('has a ground that nothing shines through', async () => {
    await renderIn(design, inBox({ columns: many, defaultSelection: { mode: 'include', ids: new Set(['Bries']) } }));
    const clear = [...document.querySelectorAll<HTMLElement>('[data-frozen], [data-slot="table-foot"] td')].filter(
      (cell) => {
        const { backgroundColor, backgroundImage } = getComputedStyle(cell);
        return /, 0(\.\d+)?\)$|\/ 0/.test(backgroundColor) && backgroundImage === 'none';
      },
    );
    expect(clear.map((cell) => cell.textContent)).toEqual([]);
  });
});

test.each(packagedDesigns)(
  'rows have the height that the app chose in $id, also when they are compact and have a sign',
  async (design) => {
    const own: readonly DataTableColumn<Person>[] = [
      columns[0]!,
      { ...columns[1]!, cell: ({ city }) => <StatusIcon status="ok">{city}</StatusIcon> },
    ];
    await renderIn(design, inBox({ columns: own, rowHeight: 'sm', selectable: true, onRowPress: () => undefined }), {
      density: 'compact',
    });
    const asked = Number.parseFloat(getComputedStyle(slot('table')).getPropertyValue('--ui-row-sm'));
    expect(asked).toBeGreaterThan(0);
    for (const row of slots('table-row').filter(({ textContent }) => /Anker|Bries|Duin/.test(textContent)))
      expect(row.getBoundingClientRect().height).toBeCloseTo(asked, 0);
  },
);
