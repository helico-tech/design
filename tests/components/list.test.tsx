import { DesignProvider, EmptyState, everything, IconButton, type IdSet, nothing, only } from '@helico-tech/ui';
import { List, type ListProps } from '@helico-tech/ui/list';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { type Customer, makeCustomers } from '../../apps/showcase/src/data/customers';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, settle, settleSize, slot, slots } from '../support/render';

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
/** The words of the row with the focus. Without a row nothing, because the page itself has all words. */
const focused = (): string | null | undefined => document.activeElement?.closest('[role="row"]')?.textContent;
const chosen = (selection: IdSet): readonly string[] => [...selection.ids];
/** The first row that people see all of. */
const firstInView = (): HTMLElement => {
  const { top } = slot('list').getBoundingClientRect();
  return slots('list-item').find((row) => row.getBoundingClientRect().top >= top)!;
};
const topOf = (name: string): number =>
  slots('list-item')
    .find((row) => row.textContent.includes(name))!
    .getBoundingClientRect().top;
const isAtEnd = (): boolean => {
  const { scrollTop, scrollHeight, clientHeight } = slot('list');
  return scrollHeight - clientHeight - scrollTop <= 2;
};
const icon = <svg viewBox="0 0 24 24" />;
/** The longest words that a German app has. */
const german = {
  title: 'Donaudampfschifffahrtsgesellschaftskapitän Achterberg-Westerhuis',
  description: 'Rechtsschutzversicherungsgesellschaften und Geschwindigkeitsbegrenzungen',
  meta: 'vorgestern Vormittag, 08:30 Uhr mitteleuropäischer Zeit',
};

describe.each(designs)('List in $id', (design) => {
  test('begins all names at one place, read or not', async () => {
    const renderItem: ListProps<Customer>['renderItem'] = ({ id, name, city }) => ({
      title: name,
      description: city,
      unread: id === customers[0]!.id,
    });
    await renderIn(design, list({ renderItem }));
    const starts = slots('list-item-title')
      .slice(0, 2)
      .map((title) => {
        const words = document.createRange();
        // The last of it: before the name are words that only a screen reader says.
        words.selectNodeContents(title.lastChild!);
        return Math.round(words.getBoundingClientRect().left);
      });
    expect(starts[0]).toBe(starts[1]);
  });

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

  test('does not adjust scroll while row resize notifications are being delivered', async () => {
    await renderIn(design, list());
    await settleSize();
    const root = slot('list');
    root.scrollTop = 4000;
    await settleSize();
    const row = root.querySelector<HTMLElement>('[data-index="0"]')!;
    const top = () => root.scrollTop;
    const before = top();
    const height = row.getBoundingClientRect().height;
    const delivered = new Promise<number>((resolve) => {
      const observer = new ResizeObserver(() => {
        if (row.getBoundingClientRect().height <= height) return;
        observer.disconnect();
        resolve(top());
      });
      observer.observe(row);
    });
    row.style.minBlockSize = `${height + 40}px`;
    expect(await delivered).toBe(before);
    await expect.poll(top).toBe(before + 40);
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

  test('goes on after several rows that go at once, also when others came above them', async () => {
    const some = customers.slice(0, 9);
    const screen = await renderAgainIn(design, list({ items: some, selectionMode: 'multiple', holdPlace: true }));
    await pressTab();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
    expect(focused()).toContain(some[4]!.name);
    // Two new ones on top, and then the three chosen ones go away: the next is the sixth, and not one three further on.
    const more = [...customers.slice(100, 102), ...some];
    await screen.rerender(list({ items: more, selectionMode: 'multiple', holdPlace: true }));
    expect(focused()).toContain(some[4]!.name);
    const left = more.filter((one) => !some.slice(2, 5).includes(one));
    await screen.rerender(list({ items: left, selectionMode: 'multiple', holdPlace: true }));
    await expect.poll(focused).toContain(some[5]!.name);
    await userEvent.keyboard('{ArrowUp}');
    expect(focused()).toContain(some[1]!.name);
  });

  test('gives the focus to the row that takes the place of a row that is gone', async () => {
    const some = customers.slice(0, 4);
    const screen = await renderAgainIn(design, list({ items: some }));
    await pressTab();
    await userEvent.keyboard('{ArrowDown}');
    await screen.rerender(list({ items: some.filter((_, index) => index !== 1) }));
    expect(focused()).toContain(some[2]!.name);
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
    await screen
      .getByRole('button', { name: /^Show more/ })
      .first()
      .click();
    expect(slots('list-item').length).toBeLessThan(rows);
  });

  test('opens with a press and with Enter, and leaves the buttons in a row alone', async () => {
    const onItemPress = vi.fn<(item: Customer) => void>();
    const onArchive = vi.fn();
    const screen = await renderIn(
      design,
      list({
        items: customers.slice(0, 3),
        renderItem: ({ name }) => ({
          title: name,
          actions: <IconButton label={`Archive ${name}`} icon={icon} tooltip={false} onClick={() => onArchive(name)} />,
        }),
        onItemPress,
      }),
    );
    await screen.getByRole('button', { name: `Archive ${customers[1]!.name}` }).click();
    expect(onArchive).toHaveBeenCalledWith(customers[1]!.name);
    expect(onItemPress).not.toHaveBeenCalled();
    await screen.getByText(customers[2]!.name, { exact: true }).click();
    expect(onItemPress).toHaveBeenLastCalledWith(customers[2]);
    await userEvent.keyboard('{ArrowUp}{Enter}');
    expect(onItemPress).toHaveBeenLastCalledWith(customers[1]);
    // Only the buttons of the row with the keys are stops, and Escape goes back from them.
    await pressTab();
    expect(document.activeElement?.getAttribute('aria-label')).toBe(`Archive ${customers[1]!.name}`);
    await userEvent.keyboard('{Escape}');
    expect(place()).toBe('1');
  });

  test.each(['1', '2', '3'] as const)(
    'keeps the parts of a row at 320 pixels with German words, lines %s',
    async (lines) => {
      const items = customers.slice(0, 2);
      await renderIn(
        design,
        list({
          items,
          lines,
          selectionMode: 'multiple',
          boxes: true,
          renderItem: () => ({ ...german, actions: <IconButton label="Archivieren" icon={icon} /> }),
        }),
      );
      const box = slot('list').getBoundingClientRect();
      expect(slots('list-item-title')[0]!.getBoundingClientRect().width).toBeGreaterThan(60);
      for (const name of ['list-item-meta', 'list-item-actions', 'list-item-select']) {
        const part = slots(name)[0]!.getBoundingClientRect();
        expect(part.right, name).toBeLessThanOrEqual(box.right + 1);
        expect(part.left, name).toBeGreaterThanOrEqual(box.left - 1);
        expect(part.width, name).toBeGreaterThan(8);
      }
    },
  );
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

/** What no design decides, in the bare one. */
const plain = designs.at(-1)!;

describe('List', () => {
  // With 30 all of them would fit in the page.
  test.each([30, 400])('keeps what people read in its place when items come above %i others', async (count) => {
    const items = customers.slice(100, 100 + count);
    const screen = await renderAgainIn(plain, list({ items, holdPlace: true }));
    await settleSize();
    slot('list').scrollTop = 500;
    await settleSize();
    const name = firstInView().querySelector('[data-slot="list-item-title"]')!.textContent;
    const before = topOf(name);
    await screen.rerender(list({ items: [...customers.slice(0, 7), ...items], holdPlace: true }));
    await settleSize();
    expect(Math.abs(topOf(name) - before)).toBeLessThanOrEqual(2);
  });

  test.each([30, 400])('starts at the end of %i and stays there, unless people read further up', async (count) => {
    const show: ListProps<Customer>['renderItem'] = ({ name, city }) => ({
      title: name,
      // Not all of the same height.
      description: name.length % 2 ? city : <span style={{ display: 'block', height: 70 }}>{city}</span>,
    });
    const screen = await renderAgainIn(
      plain,
      list({ items: customers.slice(0, count), follow: true, renderItem: show }),
    );
    await expect.poll(isAtEnd).toBe(true);
    await screen.rerender(list({ items: customers.slice(0, count + 2), follow: true, renderItem: show }));
    await expect.poll(() => slots('list-item').at(-1)?.textContent).toContain(customers[count + 1]!.name);
    await expect.poll(isAtEnd).toBe(true);
    // The keys begin at the end too, and go on from there.
    await pressTab();
    expect(place()).toBe(String(count + 1));
    await userEvent.keyboard('{ArrowUp}');
    expect(place()).toBe(String(count));
    slot('list').scrollTop = 200;
    await settleSize();
    const top = slot('list').scrollTop;
    await screen.rerender(list({ items: customers.slice(0, count + 4), follow: true, renderItem: show }));
    await settleSize();
    expect(Math.abs(slot('list').scrollTop - top)).toBeLessThanOrEqual(2);
  });

  test('keeps the keys on their row when another one comes above it', async () => {
    const items = customers.slice(1, 5);
    const screen = await renderAgainIn(plain, list({ items }));
    await pressTab();
    await screen.rerender(list({ items: [customers[0]!, ...items] }));
    expect(focused()).toContain(customers[1]!.name);
    await userEvent.keyboard('{ArrowDown}');
    expect(focused()).toContain(customers[2]!.name);
  });

  test('asks for more near the end, once for each part that comes', async () => {
    const onMore = vi.fn();
    const items = customers.slice(0, 200);
    const screen = await renderAgainIn(plain, list({ items, total: 3000, more: 'ready', onMore }));
    await settleSize();
    expect(onMore).not.toHaveBeenCalled();
    expect(slot('list').getAttribute('aria-rowcount')).toBe('3000');
    slot('list').scrollTop = slot('list').scrollHeight;
    await expect.poll(() => onMore.mock.calls.length).toBe(1);
    await screen.rerender(list({ items, total: 3000, more: 'loading', onMore }));
    await screen.rerender(list({ items: customers.slice(0, 400), total: 3000, more: 'ready', onMore }));
    await settleSize();
    expect(onMore).toHaveBeenCalledTimes(1);
  });

  test('says that more did not come, asks again, and keeps the keys when everything is there', async () => {
    const onMore = vi.fn();
    const items = customers.slice(0, 4);
    const screen = await renderAgainIn(plain, list({ items, more: 'failed', onMore }));
    await expect.element(screen.getByRole('alert')).toBeVisible();
    await screen.getByRole('button', { name: 'Try again' }).click();
    expect(onMore).toHaveBeenCalledOnce();
    await screen.rerender(list({ items, more: 'loading', onMore }));
    expect(slot('list-more').dataset['loading']).toBe('');
    await screen.rerender(list({ items: customers.slice(0, 7), onMore }));
    expect(focused()).toContain(customers[3]!.name);
    await userEvent.keyboard('{ArrowDown}');
    expect(focused()).toContain(customers[4]!.name);
  });

  test('does not say how many there are when more can come and nobody knows how many', async () => {
    const part = { items: customers.slice(0, 30), onMore: () => undefined };
    const screen = await renderAgainIn(plain, list({ ...part, more: 'ready' }));
    expect(slot('list').getAttribute('aria-rowcount')).toBe('-1');
    await screen.rerender(list(part));
    expect(slot('list').getAttribute('aria-rowcount')).toBe('30');
  });

  test('asks by itself only as long as rows come into view, and not into groups that are closed', async () => {
    const onMore = vi.fn();
    const groups = { of: ({ country }: Customer) => country, collapsible: true };
    const show = (count: number, more: 'loading' | 'ready'): React.ReactElement =>
      list({ items: customers.slice(0, count), groups, defaultOpen: nothing, more, onMore });
    const screen = await renderAgainIn(plain, show(1000, 'ready'));
    const names = slots('list-group').length;
    for (const count of [1100, 1200, 1300]) {
      // oxlint-disable-next-line no-await-in-loop -- One answer after the other.
      await screen.rerender(show(count, 'loading'));
      // oxlint-disable-next-line no-await-in-loop -- As above.
      await screen.rerender(show(count, 'ready'));
    }
    await settle();
    expect(slots('list-group')).toHaveLength(names);
    expect(onMore).toHaveBeenCalledOnce();
    await screen.getByRole('button', { name: 'Load more' }).click();
    expect(onMore).toHaveBeenCalledTimes(2);
  });

  test('keeps its rows and its place when it goes above 50 rows', async () => {
    const show = (count: number): React.ReactElement =>
      list({
        items: customers.slice(0, count),
        renderItem: ({ name, city }) => ({ title: name, description: city, actions: <input aria-label={name} /> }),
      });
    const screen = await renderAgainIn(plain, show(45));
    await settleSize();
    slot('list').scrollTop = 900;
    await settle();
    const [item, top] = [firstInView(), slot('list').scrollTop];
    const before = item.getBoundingClientRect().top;
    const input = item.querySelector('input')!;
    input.focus();
    await userEvent.keyboard('Hello');
    await screen.rerender(show(200));
    await settleSize();
    expect(Math.abs(slot('list').scrollTop - top)).toBeLessThanOrEqual(2);
    expect(item.isConnected).toBe(true);
    expect(Math.abs(item.getBoundingClientRect().top - before)).toBeLessThanOrEqual(2);
    expect(input.value).toBe('Hello');
    expect(document.activeElement).toBe(input);
  });

  test('keeps the words in a row that gets another place', async () => {
    const show = (items: readonly Customer[]): React.ReactElement =>
      list({ items, renderItem: ({ name }) => ({ title: name, actions: <input aria-label={name} /> }) });
    const [first, ...rest] = customers.slice(0, 31);
    const screen = await renderAgainIn(plain, show(rest));
    const input = slots('list-item')[7]!.querySelector('input')!;
    input.focus();
    await userEvent.keyboard('Hello');
    for (const items of [[first!, ...rest], rest.toReversed()]) {
      // oxlint-disable-next-line no-await-in-loop -- One order after the other.
      await screen.rerender(show(items));
      expect(input.isConnected).toBe(true);
      expect(input.value).toBe('Hello');
    }
  });

  test('begins a range again after the app gave up the choice', async () => {
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    const show = (selection: IdSet): React.ReactElement =>
      list({ items: customers.slice(0, 9), selectionMode: 'multiple', selection, onSelectionChange });
    const ids = (from: number, to: number): string[] => customers.slice(from, to).map(idOf);
    const screen = await renderAgainIn(plain, show(nothing));
    await userEvent.click(slots('list-item')[0]!);
    await screen.rerender(show(onSelectionChange.mock.lastCall![0]));
    await userEvent.click(slots('list-item')[3]!, { modifiers: ['Shift'] });
    await screen.rerender(show(onSelectionChange.mock.lastCall![0]));
    expect(chosen(onSelectionChange.mock.lastCall![0])).toEqual(ids(0, 4));
    // The app keeps only the last one. What it took out may not come back.
    await screen.rerender(show(only(customers[8]!.id)));
    await userEvent.click(slots('list-item')[1]!, { modifiers: ['Shift'] });
    expect(new Set(chosen(onSelectionChange.mock.lastCall![0]))).toEqual(new Set([...ids(0, 2), ...ids(8, 9)]));
  });

  test('goes on at the next row when an action takes its row away', async () => {
    function Inbox(): React.ReactElement {
      const [items, setItems] = React.useState(customers.slice(0, 4));
      return list({
        items,
        renderItem: (item) => ({
          title: item.name,
          actions: (
            <IconButton
              label="Archive"
              icon={icon}
              onClick={() => setItems((before) => before.filter((one) => one !== item))}
            />
          ),
        }),
        empty: <EmptyState title="All done" />,
      });
    }
    const screen = await renderIn(plain, <Inbox />);
    await pressTab();
    await userEvent.keyboard('{ArrowDown}');
    const archive = async (): Promise<void> => {
      await pressTab();
      await userEvent.keyboard('{Enter}');
    };
    await archive();
    await expect.poll(focused).toContain(customers[2]!.name);
    await archive();
    await expect.poll(focused).toContain(customers[3]!.name);
    await archive();
    await expect.poll(focused).toContain(customers[0]!.name);
    await pressTab();
    await userEvent.keyboard('{Enter}');
    await expect.element(screen.getByText('All done')).toBeVisible();
    expect(document.activeElement).toBe(slot('list'));
  });

  test('chooses with boxes, and with Shift from the row where the keys were', async () => {
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    const onItemPress = vi.fn();
    const screen = await renderIn(
      plain,
      list({
        items: customers.slice(0, 6),
        selectionMode: 'multiple',
        boxes: true,
        isDisabled: (one) => one === customers[1],
        onSelectionChange,
        onItemPress,
      }),
    );
    const last = (): readonly string[] => chosen(onSelectionChange.mock.lastCall![0]);
    await pressTab();
    await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
    expect(last()).toEqual([customers[0]!.id, customers[2]!.id]);
    await expect.element(screen.getByText('Selected: 2')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(last()).toEqual([]);
    const box = (index: number): ReturnType<typeof screen.getByRole> =>
      screen.getByRole('checkbox', { name: `Select ${customers[index]!.name}` });
    await expect.element(box(1)).toHaveAttribute('aria-disabled', 'true');
    await box(2).click();
    await box(4).click({ modifiers: ['Shift'] });
    expect(last()).toEqual(customers.slice(2, 5).map(idOf));
    // A press on the row opens it, and the choice stays.
    await screen.getByText(customers[5]!.name).click();
    expect(onItemPress).toHaveBeenCalledWith(customers[5]);
    expect(last()).toHaveLength(3);
    await userEvent.keyboard('{Control>}a{/Control}');
    expect(last()).toHaveLength(5);
  });

  test('keeps the whole range when it starts where nobody can choose, and leaves such a row out of "all"', async () => {
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    const props = { items: customers.slice(0, 5), isDisabled: (one: Customer) => one === customers[0] };
    const screen = await renderAgainIn(
      plain,
      list({ ...props, selectionMode: 'multiple', boxes: true, onSelectionChange }),
    );
    await pressTab();
    await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowDown}{ArrowDown}{/Shift}');
    expect(chosen(onSelectionChange.mock.lastCall![0])).toEqual(customers.slice(1, 4).map(idOf));
    await screen.rerender(list({ ...props, selectionMode: 'multiple', boxes: true, selection: everything }));
    expect(slots('list-item').map((row) => row.dataset['selected'])).toEqual([undefined, '', '', '', '']);
    expect(screen.getByRole('checkbox').elements()[0]).not.toBeChecked();
  });

  test('chooses all, and gives it up, also from the name of a group', async () => {
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    const items = customers.slice(0, 3);
    await renderIn(
      plain,
      list({ items, groups: { of: () => 'All' }, selectionMode: 'multiple', boxes: true, onSelectionChange }),
    );
    await pressTab();
    expect(focused()).toBe('All3');
    await userEvent.keyboard('{Control>}a{/Control}');
    expect(onSelectionChange).toHaveBeenCalledOnce();
    expect(chosen(onSelectionChange.mock.lastCall![0])).toEqual(items.map(idOf));
    await userEvent.keyboard('{Escape}');
    expect(chosen(onSelectionChange.mock.lastCall![0])).toEqual([]);
  });

  test('does not open a row when people mark its words to copy them', async () => {
    const onItemPress = vi.fn();
    const screen = await renderIn(plain, list({ items: customers.slice(0, 3), onItemPress }));
    const title = screen.getByText(customers[1]!.name);
    getSelection()!.selectAllChildren(title.element());
    title.element().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(onItemPress).not.toHaveBeenCalled();
    getSelection()!.removeAllRanges();
    await title.click();
    expect(onItemPress).toHaveBeenCalledOnce();
  });

  test('chooses with a press, with Shift and with Control', async () => {
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    const onItemPress = vi.fn();
    const items = customers.slice(0, 6);
    const screen = await renderIn(plain, list({ items, selectionMode: 'multiple', onSelectionChange, onItemPress }));
    const last = (): readonly string[] => chosen(onSelectionChange.mock.lastCall![0]);
    const press = (index: number, ...modifiers: ('ControlOrMeta' | 'Shift')[]): Promise<void> =>
      screen.getByText(customers[index]!.name).click({ modifiers });
    await press(1);
    await press(3, 'Shift');
    expect(last()).toEqual(customers.slice(1, 4).map(idOf));
    await press(2, 'ControlOrMeta');
    expect(last()).toEqual([customers[1]!.id, customers[3]!.id]);
    expect(onItemPress).toHaveBeenCalledOnce();
  });

  test('has one choice at most with single, and does what its owner says when the app has the value', async () => {
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    const props = { items: customers.slice(0, 4), selectionMode: 'single', onSelectionChange } as const;
    const screen = await renderAgainIn(plain, list({ ...props, selection: only(customers[0]!.id) }));
    await pressTab();
    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(chosen(onSelectionChange.mock.lastCall![0])).toEqual([customers[1]!.id]);
    const on = (): (string | undefined)[] =>
      slots('list-item').map((row) => (row.getAttribute('aria-selected') === 'true' ? 'on' : row.dataset['selected']));
    expect(on()).toEqual(['on', undefined, undefined, undefined]);
    await screen.rerender(list({ ...props, selection: everything }));
    expect(on()).toEqual(['on', 'on', 'on', 'on']);
    await screen.rerender(list({ ...props, selection: nothing }));
    expect(on()).toEqual([undefined, undefined, undefined, undefined]);
  });

  test('closes groups with the keys, mirrored from right to left, and tells an app that has the value', async () => {
    const onOpenChange = vi.fn<(open: IdSet) => void>();
    const groups = {
      of: ({ city }: Customer) => city,
      label: (city: string, items: readonly Customer[]) => `${city}, ${items.length}`,
      collapsible: true,
    };
    const items = customers.slice(0, 8);
    const city = items[0]!.city;
    const screen = await renderAgainIn(plain, list({ items, groups, onOpenChange }), { direction: 'rtl' });
    await pressTab();
    expect(document.activeElement?.getAttribute('aria-expanded')).toBe('true');
    expect(slots('list-group-name')[0]!.textContent).toMatch(new RegExp(`^${city}, \\d$`));
    await userEvent.keyboard('{ArrowLeft}');
    expect(onOpenChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowRight}');
    expect(onOpenChange).toHaveBeenLastCalledWith({ mode: 'exclude', ids: new Set([city]) });
    expect(document.activeElement?.getAttribute('aria-expanded')).toBe('false');
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement?.getAttribute('aria-expanded')).toBe('true');
    await screen.rerender(list({ items, groups, onOpenChange, open: nothing }));
    expect(slots('list-item')).toHaveLength(0);
    await userEvent.keyboard('{Enter}');
    expect(slots('list-item')).toHaveLength(0);
    expect(onOpenChange).toHaveBeenLastCalledWith(only(city));
    // Each row has its number, and with groups nobody knows how many there will be.
    expect(slots('list-group').map((row) => row.getAttribute('aria-rowindex'))).toEqual(
      slots('list-group').map((_, index) => String(index + 1)),
    );
    await screen.rerender(list({ items, groups, total: 900 }));
    expect(slot('list').getAttribute('aria-rowcount')).toBe('-1');
  });

  test('goes to an item by its letters only when the app says what they are', async () => {
    const onKeyDown = vi.fn();
    const items = ['Alve', 'Bode', 'Brink'].map((name, index) => Object.assign({}, customers[index], { name }));
    const screen = await renderAgainIn(plain, list({ items, onKeyDown }));
    await pressTab();
    await userEvent.keyboard('b');
    expect(place()).toBe('0');
    expect(onKeyDown).toHaveBeenCalled();
    await screen.rerender(list({ items, getText: ({ name }) => name }));
    await userEvent.keyboard('br');
    expect(place()).toBe('2');
  });

  test('gives the app its own events, and hears a key only when the app leaves it', async () => {
    const heard = {
      onFocus: vi.fn(),
      onBlur: vi.fn(),
      onKeyDown: vi.fn((event: React.KeyboardEvent) => {
        if (event.key === 'ArrowUp') event.preventDefault();
      }),
    };
    const ref = vi.fn();
    await renderIn(
      plain,
      list({ items: customers.slice(0, 3), ...heard, ref, id: 'inbox', className: 'mine', 'aria-describedby': 'hint' }),
    );
    await pressTab();
    await userEvent.keyboard('{ArrowDown}{ArrowUp}');
    expect(place()).toBe('1');
    expect(heard.onFocus).toHaveBeenCalled();
    expect(heard.onKeyDown).toHaveBeenCalledTimes(2);
    (document.activeElement as HTMLElement).blur();
    expect(heard.onBlur).toHaveBeenCalled();
    expect(ref).toHaveBeenCalledWith(slot('list'));
    expect(slot('list')).toMatchObject({ id: 'inbox', className: 'mine' });
    expect(slot('list').getAttribute('aria-describedby')).toBe('hint');
  });

  test('hears a press on a row inside something that takes the focus, such as the panel of a tab', async () => {
    const onItemPress = vi.fn();
    const screen = await renderIn(
      plain,
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- As Base UI makes it.
      <div role="tabpanel" aria-label="Mail" tabIndex={0}>
        {list({ items: customers.slice(0, 3), onItemPress })}
      </div>,
    );
    await screen.getByText(customers[1]!.name).click();
    expect(onItemPress).toHaveBeenCalledWith(customers[1]);
  });

  test('shows what it is about: unread, struck, tone, the one that is open, and what nobody can press', async () => {
    const onItemPress = vi.fn();
    await renderIn(
      plain,
      list({
        items: customers.slice(0, 3),
        renderItem: ({ name }) => ({
          title: name,
          media: icon,
          meta: '08:30',
          unread: name === customers[0]!.name,
          ...(name === customers[1]!.name ? { struck: 'Cancelled', tone: 'danger' as const } : {}),
        }),
        current: customers[1]!.id,
        isDisabled: (one) => one === customers[2],
        onItemPress,
        lines: '1',
        fill: false,
        loading: true,
      }),
    );
    const [unread, struck, off] = slots('list-item');
    expect(unread!.textContent).toContain('Unread');
    expect(unread!.dataset).toMatchObject({ unread: '', tone: 'neutral', pressable: '' });
    expect(struck!.querySelector('s')!.textContent).toBe(customers[1]!.name);
    expect(struck!.textContent).toContain('Cancelled');
    expect(struck!.dataset).toMatchObject({ struck: '', tone: 'danger', current: '' });
    expect(struck!.getAttribute('aria-current')).toBe('true');
    expect(off!.dataset['pressable']).toBeUndefined();
    off!.click();
    off!.focus();
    await userEvent.keyboard('{Enter}');
    expect(onItemPress).not.toHaveBeenCalled();
    expect(slot('list').dataset).toMatchObject({ lines: '1', loading: '' });
    expect(slot('list').dataset['fill']).toBeUndefined();
    expect(slot('list').getAttribute('aria-busy')).toBe('true');
    // The old rows stay, and people who hear the page know that others come.
    await expect.poll(() => document.querySelector('[role="status"]')?.textContent).toBe('Loading');
  });

  test('says that it is empty, or that the first items are on their way', async () => {
    const screen = await renderAgainIn(plain, list({ items: [], loading: true }));
    expect(slots('skeleton').length).toBeGreaterThan(2);
    expect(slots('list-empty')).toHaveLength(0);
    await screen.rerender(list({ items: [], empty: <EmptyState title="No messages" /> }));
    await expect.element(screen.getByText('No messages')).toBeVisible();
    expect(slot('list').dataset['empty']).toBe('');
  });

  test('is as high as its rows without fill, and never higher than the window', async () => {
    await page.viewport(800, 500);
    const screen = await renderAgainIn(
      plain,
      <List label="A" items={customers.slice(0, 2)} getKey={idOf} renderItem={({ name }) => ({ title: name })} />,
    );
    expect(slot('list').getBoundingClientRect().height).toBeLessThan(200);
    await screen.rerender(
      <List label="A" items={customers} getKey={idOf} renderItem={({ name }) => ({ title: name })} />,
    );
    await settle();
    expect(slot('list').getBoundingClientRect().height).toBeLessThanOrEqual(500);
    expect(slots('list-item').length).toBeLessThan(80);
  });

  test('has all rows on paper', async () => {
    await renderIn(plain, list({ items: customers.slice(0, 300) }));
    expect(slots('list-item').length).toBeLessThan(80);
    globalThis.dispatchEvent(new Event('beforeprint'));
    expect(slots('list-item')).toHaveLength(300);
    globalThis.dispatchEvent(new Event('afterprint'));
    await expect.poll(() => slots('list-item').length).toBeLessThan(80);
  });

  test('writes its counts as the language does, and has no style in the HTML of a server', async () => {
    await renderIn(plain, list({ items: customers.slice(0, 1200), groups: { of: () => 'All' } }), { locale: 'de-DE' });
    expect(slot('list-group-count').textContent).toBe('1.200');
    const html = renderToString(
      <DesignProvider design={plain}>
        <List label="A" items={customers} getKey={idOf} renderItem={({ name }) => ({ title: name })} follow />
      </DesignProvider>,
    );
    expect(html).toContain(customers[0]!.name);
    expect(html).not.toMatch(/data-slot="list[^>]*style=/);
  });
});
