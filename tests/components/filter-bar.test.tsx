import { type ChoiceOption, type Filter, FilterBar, type FilterBarProps } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { holdFrames, pressTab, renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

const fields: FilterBarProps['fields'] = [
  {
    id: 'status',
    label: 'Status',
    kind: 'choice',
    items: [
      { value: 'late', label: 'Pays late' },
      { value: 'blocked', label: 'Blocked' },
    ],
  },
  { id: 'name', label: 'Name', kind: 'text' },
];
const more: FilterBarProps['fields'] = [...fields, { id: 'balance', label: 'Balance', kind: 'number' }];
const late: Filter = { field: 'status', test: 'is', values: ['late'] };
const byName = (value: string): Filter => ({ field: 'name', test: 'contains', values: [value] });
const button = (name: string) => page.getByRole('button', { name, exact: true });
const addFilter = async (name: string): Promise<void> => {
  await button('Filter').click();
  await page.getByRole('menuitem', { name }).click();
};

describe.each(designs)('FilterBar in $id', (design) => {
  test('adds a filter, and tells the app only when it is whole', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(design, <FilterBar fields={fields} onValueChange={onValueChange} />);
    await screen.getByRole('button', { name: 'Filter', exact: true }).click();
    await screen.getByRole('menuitem', { name: 'Name' }).click();
    const field = screen.getByRole('textbox', { name: 'Name' });
    await expect.element(field).toBeVisible();
    expect(onValueChange).not.toHaveBeenCalled();
    await field.fill('Duin');
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith([{ field: 'name', test: 'contains', values: ['Duin'] }]);
    expect(slot('filter-bar-value').textContent).toBe('Duin');
  });

  test('has all that people type right after they choose a field, before the browser has drawn a frame', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(design, <FilterBar fields={fields} onValueChange={onValueChange} />);
    await screen.getByRole('button', { name: 'Filter', exact: true }).click();
    const item = screen.getByRole('menuitem', { name: 'Status' });
    await expect.element(item).toBeVisible();
    await settle();
    const release = holdFrames();
    try {
      (item.element() as HTMLElement).click();
      await userEvent.keyboard('block');
      expect((slot('combobox-input') as HTMLInputElement).value).toBe('block');
    } finally {
      release();
    }
    // The Escape is for the list of values, which lies over the button.
    await userEvent.keyboard('{Enter}{Escape}');
    await button('Apply').click();
    expect(onValueChange).toHaveBeenLastCalledWith([{ field: 'status', test: 'is', values: ['blocked'] }]);
  });

  test('changes how a filter compares, and takes it away', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <FilterBar
        fields={fields}
        defaultValue={[{ field: 'status', test: 'is', values: ['late', 'blocked'] }]}
        onValueChange={onValueChange}
      />,
    );
    expect(slot('filter-bar-value').textContent).toBe('Pays late, Blocked');
    await screen.getByRole('button', { name: 'is any of' }).click();
    await screen.getByRole('menuitemradio', { name: 'is none of' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith([{ field: 'status', test: 'isNot', values: ['late', 'blocked'] }]);
    await screen.getByRole('button', { name: 'Remove Status' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith([]);
    expect(slots('filter-bar-chip')).toHaveLength(0);
    await expect.element(button('Filter')).toHaveFocus();
  });

  test('asks for a value when a test without one gets another, and tells the app only when it is there', async () => {
    const onValueChange = vi.fn();
    const empty: Filter = { field: 'name', test: 'empty', values: [] };
    await renderIn(design, <FilterBar fields={fields} value={[late, empty]} onValueChange={onValueChange} />);
    const change = async (from: string, to: string): Promise<void> => {
      await button(from).click();
      await page.getByRole('menuitemradio', { name: to, exact: true }).click();
    };
    await change('is empty', 'contains');
    expect(slots('filter-bar-chip')).toHaveLength(2);
    const text = page.getByRole('textbox', { name: 'Name' });
    await expect.element(text).toHaveFocus();
    // Without a value it is what it was.
    await userEvent.keyboard('{Escape}');
    await expect.element(button('is empty')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    await change('is empty', 'contains');
    await expect.element(text).toHaveFocus();
    await userEvent.keyboard('Duin{Enter}');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith([late, byName('Duin')]);
  });

  test('forgets a filter that got no value, and the focus goes back', async () => {
    const onValueChange = vi.fn();
    await renderIn(design, <FilterBar fields={fields} onValueChange={onValueChange} />);
    await addFilter('Name');
    await expect.element(page.getByRole('textbox', { name: 'Name' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('filter-bar-chip').length).toBe(0);
    await expect.element(button('Filter')).toHaveFocus();
    // Only a space is no value.
    await addFilter('Name');
    await expect.element(page.getByRole('textbox', { name: 'Name' })).toHaveFocus();
    await userEvent.keyboard(' {Enter}');
    await expect.poll(() => slots('filter-bar-chip').length).toBe(0);
    await expect.element(button('Filter')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('keeps a new filter when people first choose how it compares', async () => {
    const onValueChange = vi.fn();
    await renderIn(design, <FilterBar fields={fields} onValueChange={onValueChange} />);
    await addFilter('Name');
    await expect.element(page.getByRole('textbox', { name: 'Name' })).toHaveFocus();
    await button('contains').click();
    await page.getByRole('menuitemradio', { name: 'does not contain' }).click();
    expect(slot('filter-bar-test').textContent).toBe('does not contain');
    // It says in words that something is missing.
    expect(slot('filter-bar-chip')).toHaveAttribute('data-invalid');
    expect(onValueChange).not.toHaveBeenCalled();
    await button('Change the filter Name: choose a value').click();
    await page.getByRole('textbox', { name: 'Name' }).fill('Duin');
    await button('Apply').click();
    expect(onValueChange).toHaveBeenLastCalledWith([{ field: 'name', test: 'notContains', values: ['Duin'] }]);
    await expect.element(button('Change the filter Name: Duin')).toHaveFocus();
    await button('does not contain').click();
    await page.getByRole('menuitemradio', { name: 'is empty', exact: true }).click();
    expect(onValueChange).toHaveBeenLastCalledWith([{ field: 'name', test: 'empty', values: [] }]);
    expect(slots('filter-bar-value')).toHaveLength(0);
  });

  test('takes one of two away about the same field, or all, and the focus stays in the bar', async () => {
    const onValueChange = vi.fn();
    const start = [byName('Duin'), byName('Kade'), late];
    await renderIn(design, <FilterBar fields={fields} defaultValue={start} onValueChange={onValueChange} />);
    // With an empty value it is no filter any more.
    await button('Change the filter Name: Duin').click();
    await page.getByRole('textbox', { name: 'Name' }).fill('');
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith([byName('Kade'), late]);
    expect(slots('filter-bar-value').map((value) => value.textContent)).toEqual(['Kade', 'Pays late']);
    await expect.poll(() => slots('filter-bar-chip')[0]!.contains(document.activeElement)).toBe(true);
    await button('Remove Name').click();
    await expect.poll(() => slots('filter-bar-chip')[0]!.contains(document.activeElement)).toBe(true);
    expect(onValueChange).toHaveBeenLastCalledWith([late]);
    await button('Clear filters').click();
    expect(onValueChange).toHaveBeenLastCalledWith([]);
    await expect.element(button('Filter')).toHaveFocus();
    expect(page.getByRole('button', { name: 'Clear filters' }).elements()).toHaveLength(0);
  });

  test('has several choices in one filter, with the keys only', async () => {
    const onValueChange = vi.fn();
    await renderIn(design, <FilterBar fields={fields} defaultValue={[late]} onValueChange={onValueChange} />);
    await pressTab();
    expect(document.activeElement).toBe(slot('filter-bar-test'));
    await pressTab();
    expect(document.activeElement).toBe(slot('filter-bar-value'));
    await userEvent.keyboard('{Enter}');
    const field = page.getByRole('combobox', { name: 'Status' });
    await expect.element(field).toHaveFocus();
    await userEvent.keyboard('Block');
    await expect.element(page.getByRole('option', { name: 'Blocked' })).toBeVisible();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onValueChange).not.toHaveBeenCalled();
    // The first Escape is for the list, and not for the popover.
    await userEvent.keyboard('{Escape}');
    await button('Apply').click();
    expect(onValueChange).toHaveBeenLastCalledWith([{ ...late, values: ['late', 'blocked'] }]);
    expect(slot('filter-bar-test').textContent).toBe('is any of');
  });

  test('has room for long words on a phone', async () => {
    await page.viewport(320, 640);
    const long = 'Umsatzsteueridentifikationsnummer der Donaudampfschifffahrt';
    const strings = { filterNotContains: 'enthält nicht', filterClear: 'Alle Filter entfernen', filterAdd: 'Filtern' };
    await renderIn(
      design,
      <FilterBar
        fields={[{ id: 'tax', label: long, kind: 'text' }, ...fields]}
        defaultValue={[
          { field: 'tax', test: 'notContains', values: [`${long} ${long}`] },
          { field: 'name', test: 'contains', values: [long] },
        ]}
        end="1.204 Kunden"
      />,
      { strings },
    );
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    for (const part of slot('filter-bar').querySelectorAll('button, [data-slot="filter-bar-field"]')) {
      const { left, right, width } = part.getBoundingClientRect();
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right, part.textContent).toBeLessThanOrEqual(320);
      expect(width, part.textContent).toBeGreaterThanOrEqual(16);
    }
    // The value gives up its room first.
    const name = slots('filter-bar-field')[1]!.lastElementChild!;
    expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth);
    // Of a value that is cut off people still see the start.
    const [field] = slots('filter-bar-field');
    expect(field!.getBoundingClientRect().width).toBeGreaterThan(40);
    expect(slots('filter-bar-value')[0]!.getBoundingClientRect().width).toBeGreaterThan(40);
  });
});

test('writes a number as people do, and keeps it as data', async () => {
  const onValueChange = vi.fn();
  const start: Filter[] = [{ field: 'balance', test: 'more', values: ['1204.5'] }];
  const filters = <FilterBar fields={more} defaultValue={start} onValueChange={onValueChange} />;
  await renderIn(designs[0]!, filters, { locale: 'de' });
  expect(slot('filter-bar-value').textContent).toBe('1.204,5');
  await userEvent.click(slot('filter-bar-value'));
  const field = page.getByRole('textbox', { name: 'Balance' });
  await expect.element(field).toHaveValue('1.204,5');
  await field.fill('0,125');
  await userEvent.keyboard('{Enter}');
  expect(onValueChange).toHaveBeenLastCalledWith([{ field: 'balance', test: 'more', values: ['0.125'] }]);
  expect(slot('filter-bar-value').textContent).toBe('0,125');
});

test('asks a server for the choices, and remembers their names', async () => {
  const loadItems = vi.fn((query: string): Promise<readonly ChoiceOption[]> =>
    Promise.resolve(query === '' ? [{ value: 'c-7', label: 'Duinzicht' }] : []),
  );
  const own: FilterBarProps['fields'] = [{ id: 'customer', label: 'Customer', kind: 'choice', loadItems }];
  await renderIn(designs[0]!, <FilterBar fields={own} />);
  await addFilter('Customer');
  await userEvent.click(page.getByRole('combobox', { name: 'Customer' }));
  await page.getByRole('option', { name: 'Duinzicht' }).click();
  await userEvent.keyboard('{Escape}');
  await button('Apply').click();
  expect(loadItems.mock.calls[0]).toEqual(['', expect.any(AbortSignal)]);
  await expect.poll(() => slot('filter-bar-value').textContent).toBe('Duinzicht');
  // In the list too, also when the server gives other ones now.
  loadItems.mockResolvedValue([]);
  await userEvent.click(slot('filter-bar-value'));
  await expect.element(page.getByRole('combobox', { name: 'Customer' })).toBeVisible();
  await expect.poll(() => document.querySelector('form')?.textContent).toContain('Duinzicht');
  expect(document.querySelector('form')!.textContent).not.toContain('c-7');
});

test('takes a field of the app, its words and its ways to compare', async () => {
  const onValueChange = vi.fn();
  const own: FilterBarProps['fields'] = [
    {
      id: 'since',
      label: 'Since',
      kind: 'text',
      icon: <svg data-testid="icon" />,
      tests: ['more', 'less'],
      format: (value) => `year ${value}`,
      editor: ({ values, onValuesChange, label }) => (
        <button type="button" onClick={() => onValuesChange([...values, '2024'])}>
          {`${label} has ${values.length}`}
        </button>
      ),
    },
  ];
  const screen = await renderIn(designs[0]!, <FilterBar fields={own} onValueChange={onValueChange} />);
  await addFilter('Since');
  await button('Since has 0').click();
  await expect.element(button('Since has 1')).toBeVisible();
  await button('Apply').click();
  expect(onValueChange).toHaveBeenLastCalledWith([{ field: 'since', test: 'more', values: ['2024'] }]);
  expect(slot('filter-bar-value').textContent).toBe('year 2024');
  expect(slot('filter-bar-field').querySelector('svg')).not.toBeNull();
  await button('is more than').click();
  await expect.element(screen.getByRole('menuitemradio', { name: 'is less than' })).toBeVisible();
  expect(screen.getByRole('menuitemradio').elements()).toHaveLength(2);
});

test('shows what the app has, leaves out a field that is gone, and passes on the rest', async () => {
  const ref = React.createRef<HTMLDivElement>();
  const onValueChange = vi.fn();
  const own = (value: readonly Filter[]): React.ReactElement => (
    <FilterBar
      ref={ref}
      id="filters"
      className="mine"
      aria-label="Filters of the customers"
      fields={fields}
      value={value}
      onValueChange={onValueChange}
      end={<b>214 customers</b>}
    />
  );
  const screen = await renderAgainIn(designs[0]!, own([{ field: 'gone', test: 'is', values: ['x'] }, late]));
  const bar = slot('filter-bar');
  expect(ref.current).toBe(bar);
  expect(bar).toHaveAttribute('id', 'filters');
  expect(bar).toHaveClass('mine');
  await expect.element(screen.getByRole('group', { name: 'Filters of the customers' })).toBeVisible();
  expect(slot('filter-bar-end').textContent).toBe('214 customers');
  expect(slots('filter-bar-chip')).toHaveLength(1);
  await button('Remove Status').click();
  expect(onValueChange).toHaveBeenLastCalledWith([{ field: 'gone', test: 'is', values: ['x'] }]);
  // The app has not done it, so it is still there.
  await settle();
  expect(slots('filter-bar-chip')).toHaveLength(1);
  await screen.rerender(own([byName('')]));
  expect(slot('filter-bar-field').textContent).toBe('Name');
});
