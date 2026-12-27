import type { IdSet } from '@helico-tech/ui';
import { List, type ListProps } from '@helico-tech/ui/list';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type Customer, makeCustomers } from '../../apps/showcase/src/data/customers';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, slot, slots } from '../support/render';

const customers = makeCustomers(3000);
const idOf = ({ id }: Customer): string => id;
const list = (props: Partial<ListProps<Customer>> = {}): React.ReactElement => (
  <div style={{ width: 320, height: 400 }}>
    <List
      label="Messages"
      items={customers}
      getKey={idOf}
      renderItem={({ name, city }) => ({ title: name, description: city })}
      fill
      {...props}
    />
  </div>
);
const place = (): string | null | undefined => document.activeElement?.getAttribute('data-index');

describe.each(designs)('List in $id', (design) => {
  test('has only the rows on the screen, and keeps the focus when people scroll away', async () => {
    await renderIn(design, list());
    expect(slots('list-item').length).toBeLessThan(60);
    // A part that comes or goes has no slot, or Chromium looks at every row again.
    expect([...slot('list').children].every((part) => !part.hasAttribute('data-slot'))).toBe(true);
    await pressTab();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    slot('list').scrollTop = 60_000;
    await expect.poll(() => slots('list-item').some((row) => Number(row.dataset['index']) > 500)).toBe(true);
    expect(place()).toBe('2');
    await userEvent.keyboard('{ArrowDown}');
    expect(place()).toBe('3');
  });

  test('chooses what the keys go to, and more with Shift', async () => {
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    const onItemPress = vi.fn<(item: Customer) => void>();
    await renderIn(design, list({ selectionMode: 'multiple', onSelectionChange, onItemPress }));
    await pressTab();
    await userEvent.keyboard('{ArrowDown}');
    expect([...onSelectionChange.mock.lastCall![0].ids]).toEqual([customers[1]!.id]);
    await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowDown}{ArrowUp}{/Shift}');
    expect([...onSelectionChange.mock.lastCall![0].ids]).toEqual(customers.slice(1, 3).map(idOf));
    await expect.poll(() => document.querySelector('[role="status"]')?.textContent).toBe('Selected: 2');
    await userEvent.keyboard('{Enter}');
    expect(onItemPress).toHaveBeenCalledWith(customers[2]);
  });

  test('gives the focus to the row that takes the place of a row that is gone', async () => {
    const some = customers.slice(0, 4);
    const screen = await renderAgainIn(design, list({ items: some }));
    await pressTab();
    await userEvent.keyboard('{ArrowDown}');
    await screen.rerender(list({ items: some.filter((_, index) => index !== 1) }));
    expect(document.activeElement?.textContent).toContain(some[2]!.name);
  });

  test('closes a group, and says which rows nobody can choose', async () => {
    const few = customers.slice(0, 12);
    const screen = await renderIn(
      design,
      list({
        items: few,
        groups: { of: ({ status }) => status, collapsible: true },
        selectionMode: 'multiple',
        isDisabled: (one) => one === few[0],
      }),
    );
    const rows = slots('list-item').length;
    expect(rows).toBe(12);
    expect(document.querySelectorAll('[data-slot="list-item"][aria-disabled="true"]')).toHaveLength(1);
    await screen.getByRole('button', { name: 'Show more' }).first().click();
    expect(slots('list-item').length).toBeLessThan(rows);
  });
});

test('is a tree of rows when groups can close, because only there a row can say that it is open', async () => {
  const shared = { label: 'Crossings', items: ['Alve', 'Bode'], getKey: (name: string) => name };
  const screen = await renderIn(
    designs[0]!,
    <>
      <List {...shared} renderItem={(title) => ({ title })} groups={{ of: (name) => name, collapsible: true }} />
      <List {...shared} label="Flat" renderItem={(title) => ({ title })} />
    </>,
  );
  const tree = screen.getByRole('treegrid', { name: 'Crossings' }).element();
  expect([...tree.querySelectorAll('[role="row"]')].map((row) => row.getAttribute('aria-level'))).toEqual([
    '1',
    '2',
    '1',
    '2',
  ]);
  expect(screen.getByRole('grid', { name: 'Flat' }).element().querySelector('[aria-level]')).toBeNull();
});
