import { DesignProvider, TabLinks, Tabs, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { isShown, pressTab, renderAgainIn, renderIn, settle, settleSize, slot, slots } from '../support/render';

const items = [
  { value: 'facts', label: 'Facts', panel: 'Leaves at 07:10' },
  { value: 'cargo', label: 'Cargo', count: 1048, panel: 'Cars' },
  { value: 'log', label: 'Log', disabled: true, panel: 'Nothing' },
  { value: 'crew', label: 'Crew', panel: 'Seven people' },
];

const berths = (count: number): { value: string; label: string; panel: string }[] =>
  Array.from({ length: count }, (_, index) => ({ value: `${index}`, label: `Berth ${index}`, panel: '' }));
/** As the link of a router. */
const RouterLink = ({ to, children, ...props }: React.ComponentProps<'a'> & { to: string }): React.ReactElement => (
  <a {...props} href={to}>
    {children}
  </a>
);
const open = (): string | undefined => document.querySelector('[data-slot="tab"][data-selected]')?.textContent;

describe.each(designs)('Tabs in $id', (design) => {
  test('opens with the arrow keys, and says which one is open', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(design, <Tabs label="SK 112" items={items} onValueChange={onValueChange} />);
    await expect.element(screen.getByRole('tab', { name: 'Facts' })).toHaveAttribute('aria-selected', 'true');
    await pressTab();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(screen.getByRole('tabpanel', { name: 'Cargo 1,048' })).toHaveTextContent('Cars');
    expect(onValueChange).toHaveBeenCalledWith('cargo');
    expect(slots('tab').map((tab) => tab.hasAttribute('data-selected'))).toEqual([false, true, false, false]);
  });

  test('keeps the open tab in view when they do not all fit', async () => {
    const many = Array.from({ length: 20 }, (_, index) => ({ value: `${index}`, label: `Berth ${index}`, panel: '' }));
    await renderIn(
      design,
      <div style={{ inlineSize: 300 }}>
        <Tabs label="Berths" items={many} defaultValue="15" />
      </div>,
    );
    const list = slot('tabs-list');
    const box = list.getBoundingClientRect();
    const tab = list.querySelector('[data-selected]')!.getBoundingClientRect();
    expect(tab.left).toBeGreaterThanOrEqual(box.left - 1);
    expect(tab.right).toBeLessThanOrEqual(box.right + 1);
    await expect
      .poll(() => list.hasAttribute('data-overflow-start') && list.hasAttribute('data-overflow-end'))
      .toBe(true);
  });

  test('are links when each one is a page', async () => {
    const screen = await renderIn(
      design,
      <TabLinks
        label="Meridiaan"
        items={[
          { label: 'Overview', href: '#overview' },
          { label: 'Repairs', href: '#repairs', current: true },
        ]}
      />,
    );
    await expect.element(screen.getByRole('navigation', { name: 'Meridiaan' })).toBeVisible();
    await expect.element(screen.getByRole('link', { name: 'Repairs' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('tab').elements()).toHaveLength(0);
  });

  test('starts where the app says, and passes on what it gives', async () => {
    const [ref, onValueChange] = [vi.fn(), vi.fn()];
    const icon = <svg viewBox="0 0 24 24" />;
    const screen = await renderIn(
      design,
      <Tabs
        ref={ref}
        id="crossing"
        data-test="yes"
        label="SK 112"
        defaultValue="crew"
        onValueChange={onValueChange}
        items={items.map((item) => ({ ...item, icon }))}
      />,
      { locale: 'de-DE' },
    );
    expect(slot('tabs').id).toBe('crossing');
    expect(slot('tabs').dataset['test']).toBe('yes');
    expect(ref).toHaveBeenCalledWith(slot('tabs'));
    await expect.element(screen.getByRole('tablist', { name: 'SK 112' })).toBeVisible();
    expect(open()).toBe('Crew');
    expect(slots('tab-icon')).toHaveLength(4);
    expect(slot('tab-count').textContent.trim()).toBe('1.048');
    // Not a change: people did not choose it.
    expect(onValueChange).not.toHaveBeenCalled();
    await screen.getByRole('tab', { name: 'Facts' }).click();
    expect(onValueChange.mock.calls).toEqual([['facts']]);
    await expect.element(screen.getByRole('tabpanel')).toHaveTextContent('Leaves at 07:10');
  });

  test('has the open tab and its panel in the HTML of a server, and no style', () => {
    const place = document.createElement('div');
    place.innerHTML = renderToString(
      <DesignProvider design={design}>
        <Tabs label="SK 112" items={items} defaultValue="cargo" />
      </DesignProvider>,
    );
    const chosen = place.querySelectorAll('[role="tab"][aria-selected="true"]');
    expect([...chosen].map((tab) => tab.textContent)).toEqual(['Cargo 1,048']);
    expect(chosen[0]!.hasAttribute('data-selected')).toBe(true);
    expect([...place.querySelectorAll('[role="tabpanel"]')].map((panel) => panel.textContent)).toEqual(['Cars']);
    expect(place.querySelector('[data-slot="tabs"] [style]')).toBeNull();
  });

  test('begins with the first one that is not disabled, which nobody can open', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Tabs
        label="SK 112"
        onValueChange={onValueChange}
        items={items.map((item, index) => ({ ...item, disabled: index !== 1 }))}
      />,
    );
    expect(open()).toContain('Cargo');
    await expect.element(screen.getByRole('tab', { name: 'Log' })).toHaveAttribute('aria-disabled', 'true');
    (screen.getByRole('tab', { name: 'Log' }).element() as HTMLElement).click();
    await settle();
    expect(open()).toContain('Cargo');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('follows the parent when it is controlled', async () => {
    const onValueChange = vi.fn();
    const example = (value: string): React.ReactElement => (
      <Tabs label="SK 112" items={items} value={value} onValueChange={onValueChange} />
    );
    const screen = await renderAgainIn(design, example('facts'));
    await screen.getByRole('tab', { name: 'Crew' }).click();
    expect(onValueChange.mock.calls).toEqual([['crew']]);
    await settle();
    expect(open()).toBe('Facts');
    // Once for each time that people ask, with the pointer and with the keyboard.
    await screen.getByRole('tab', { name: 'Crew' }).click();
    expect(onValueChange).toHaveBeenCalledTimes(2);
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledTimes(3);
    expect(open()).toBe('Facts');
    await screen.rerender(example('crew'));
    expect(open()).toBe('Crew');
    await expect.element(screen.getByRole('tabpanel')).toHaveTextContent('Seven people');
  });

  test('is one stop for the keyboard, with the first and the last key, and then the panel', async () => {
    const screen = await renderIn(
      design,
      <Tabs
        label="SK 112"
        items={[...items.slice(0, 3), { value: 'crew', label: 'Crew', panel: <TextField aria-label="Captain" /> }]}
      />,
      { direction: 'rtl' },
    );
    await pressTab();
    await expect.element(screen.getByRole('tab', { name: 'Facts' })).toHaveFocus();
    // The next one is at the left here.
    await userEvent.keyboard('{ArrowLeft}');
    await expect.poll(open).toContain('Cargo');
    await userEvent.keyboard('{End}');
    await expect.poll(open).toBe('Crew');
    await userEvent.keyboard('{Home}');
    await expect.poll(open).toBe('Facts');
    await userEvent.keyboard('{End}');
    await expect.poll(open).toBe('Crew');
    await pressTab();
    await expect.element(screen.getByRole('tabpanel')).toHaveFocus();
    await pressTab();
    await expect.element(screen.getByRole('textbox', { name: 'Captain' })).toHaveFocus();
  });

  test.each([true, false])('keeps what people typed in a panel that is closed: %s', async (keepMounted) => {
    const screen = await renderIn(
      design,
      <Tabs
        label="SK 112"
        keepMounted={keepMounted}
        items={[{ value: 'note', label: 'Note', panel: <TextField aria-label="Note" /> }, items[0]!]}
      />,
    );
    await screen.getByRole('textbox', { name: 'Note' }).fill('Late');
    await screen.getByRole('tab', { name: 'Facts' }).click();
    await expect.poll(() => isShown(screen.getByText('Leaves at 07:10'))).toBe(true);
    // A hidden field is still there only when the app asked for that.
    await expect
      .poll(() => document.querySelector('input')?.checkVisibility() ?? 'gone')
      .toBe(keepMounted ? false : 'gone');
    await screen.getByRole('tab', { name: 'Note' }).click();
    await expect.element(screen.getByRole('textbox', { name: 'Note' })).toHaveValue(keepMounted ? 'Late' : '');
  });

  test('opens the first one when the open one goes away', async () => {
    const example = (shown: typeof items): React.ReactElement => (
      <Tabs label="SK 112" items={shown} defaultValue="crew" />
    );
    const screen = await renderAgainIn(design, example(items));
    expect(open()).toBe('Crew');
    await screen.rerender(example(items.slice(0, 3)));
    expect(open()).toBe('Facts');
    await expect.element(screen.getByRole('tabpanel')).toHaveTextContent('Leaves at 07:10');
  });

  test.each(['ltr', 'rtl'] as const)(
    'says where there is more, and shows a part of the next one, %s',
    async (direction) => {
      const example = (count: number, width: number): React.ReactElement => (
        <div style={{ inlineSize: width }}>
          <Tabs label="Berths" items={berths(count)} defaultValue="1" />
        </div>
      );
      const screen = await renderAgainIn(design, example(20, 300), { direction });
      const list = slot('tabs-list');
      const ends = (): string =>
        ['start', 'end'].filter((end) => list.hasAttribute(`data-overflow-${end}`)).join(' and ');
      const inView = (index: number): boolean => {
        const [box, tab] = [list.getBoundingClientRect(), slots('tab')[index]!.getBoundingClientRect()];
        return tab.left >= box.left - 1 && tab.right <= box.right + 1;
      };
      // A part of the next one, or who has only a mouse could not go on.
      const peeks = (index: number): boolean => {
        const [box, tab] = [list.getBoundingClientRect(), slots('tab')[index]!.getBoundingClientRect()];
        return Math.min(box.right, tab.right) - Math.max(box.left, tab.left) > 10;
      };
      await pressTab();
      await userEvent.keyboard('{End}');
      await expect.poll(ends).toBe('start');
      expect(inView(19)).toBe(true);
      await userEvent.keyboard('{Home}');
      await expect.poll(ends).toBe('end');
      expect(inView(0)).toBe(true);
      for (let index = 1; index < 9; index += 1) {
        // oxlint-disable-next-line no-await-in-loop -- One after the other.
        await screen.getByRole('tab', { name: `Berth ${index}`, exact: true }).click({ position: { x: 5, y: 5 } });
        expect([inView(index), peeks(index - 1), peeks(index + 1)], `berth ${index}`).toEqual([true, true, true]);
      }
      await expect.poll(ends).toBe('start and end');
      // The open one stays in view in a smaller place.
      await screen.rerender(example(20, 200));
      await settleSize();
      expect(inView(8)).toBe(true);
      // Tabs that go away or come change what fits, and not the size of the list.
      await screen.rerender(example(2, 200));
      await expect.poll(ends).toBe(slot('tabs-list').scrollWidth > 202 ? 'start' : '');
      await screen.rerender(example(1, 200));
      await expect.poll(ends).toBe('');
      await screen.rerender(example(20, 200));
      await expect.poll(ends).toContain('end');
    },
  );

  test('sees tabs that come later', async () => {
    const example = (count: number): React.ReactElement => (
      <div style={{ inlineSize: 200 }}>
        <Tabs label="Berths" items={berths(count)} />
      </div>
    );
    const screen = await renderAgainIn(design, example(1));
    await settleSize();
    expect(slot('tabs-list').hasAttribute('data-overflow-end')).toBe(false);
    await screen.rerender(example(20));
    await expect.poll(() => slot('tabs-list').hasAttribute('data-overflow-end')).toBe(true);
  });

  test('has room for long words on the smallest phone', async () => {
    await page.viewport(320, 480);
    const words = 'Donaudampfschifffahrtsgesellschaftskapitänsmütze';
    await renderIn(
      design,
      <Tabs
        label="Kapitän"
        defaultValue="b"
        items={[
          { value: 'a', label: words, count: 12, panel: words },
          { value: 'b', label: `${words} ${words}`, panel: `${words}${words}` },
          { value: 'c', label: 'Log', panel: 'Nichts' },
        ]}
      />,
    );
    const [list, tab] = [slot('tabs-list').getBoundingClientRect(), slots('tab')[1]!.getBoundingClientRect()];
    // It has no room for all of it, so people read from its first word.
    expect(Math.abs(tab.left - list.left)).toBeLessThan(2);
    expect(slot('tabs-panel').scrollWidth).toBeLessThanOrEqual(slot('tabs-panel').clientWidth + 1);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  });

  test('links can be those of a router, and get nothing of the app that is not theirs', async () => {
    const [ref, onClick, onRoute] = [
      vi.fn(),
      vi.fn((event: React.MouseEvent) => event.preventDefault()),
      vi.fn((event: React.MouseEvent) => event.preventDefault()),
    ];
    const pages = [
      { label: 'Overview', href: '#overview', onClick, title: 'secret', shipId: 7 },
      { label: 'Repairs', count: 3, render: <RouterLink to="#routed" onClick={onRoute} />, current: true },
    ];
    const screen = await renderIn(design, <TabLinks ref={ref} id="ship" label="Meridiaan" items={pages} />);
    expect(ref).toHaveBeenCalledWith(slot('tabs'));
    expect(slot('tabs').id).toBe('ship');
    const [overview, repairs] = slots('tab');
    expect(overview!.getAttributeNames().toSorted()).toEqual(['data-slot', 'href']);
    expect(repairs!.getAttribute('href')).toBe('#routed');
    expect(repairs!.textContent).toBe('Repairs 3');
    await screen.getByRole('link', { name: 'Overview' }).click();
    expect(onClick).toHaveBeenCalledTimes(1);
    await screen.getByRole('link', { name: 'Repairs 3' }).click();
    expect(onRoute).toHaveBeenCalledTimes(1);
  });

  test('keeps the open tab in view when the counts of the others come later', async () => {
    const example = (count?: number): React.ReactElement => (
      <div style={{ inlineSize: 320 }}>
        <Tabs label="Berths" items={berths(12).map((item) => Object.assign(item, { count }))} defaultValue="5" />
      </div>
    );
    const isIn = (): boolean => {
      const [box, tab] = [slot('tabs-list'), slots('tab')[5]!].map((part) => part.getBoundingClientRect());
      return tab!.left >= box!.left - 1 && tab!.right <= box!.right + 1;
    };
    const screen = await renderAgainIn(design, example());
    await settleSize();
    expect(isIn()).toBe(true);
    await screen.rerender(example(1234));
    await settleSize();
    await expect.poll(isIn).toBe(true);
    // Not when they went to look at others.
    slot('tabs-list').scrollLeft = 0;
    await settle();
    await screen.rerender(example(1234567));
    await settleSize();
    expect(slot('tabs-list').scrollLeft).toBe(0);
  });

  test.each(['ltr', 'rtl'] as const)(
    'shows the beginning of a tab that is wider than the list: %s',
    async (direction) => {
      const some = [
        ...berths(3),
        { value: 'long', label: 'Donaudampfschifffahrtsgesellschaftskapitänsmütze', panel: '' },
        ...berths(6).slice(3),
      ];
      await renderIn(
        design,
        <div style={{ inlineSize: 200 }}>
          <Tabs label="Berths" items={some} defaultValue="long" />
        </div>,
        { direction },
      );
      await settleSize();
      const [box, tab] = [slot('tabs-list'), slots('tab')[3]!].map((part) => part.getBoundingClientRect());
      expect(tab!.width).toBeGreaterThan(box!.width);
      const beginning = direction === 'ltr' ? tab!.left - box!.left : box!.right - tab!.right;
      expect(beginning).toBeGreaterThanOrEqual(-1);
      expect(beginning).toBeLessThan(60);
    },
  );

  test('sees that a tab became wider', async () => {
    const example = (label: string): React.ReactElement => (
      <div style={{ inlineSize: 320 }}>
        <Tabs
          label="Berths"
          items={[
            { value: 'a', label: 'A', panel: '' },
            { value: 'b', label, panel: '' },
          ]}
        />
      </div>
    );
    const screen = await renderAgainIn(design, example('B'));
    await settleSize();
    expect(slot('tabs-list').hasAttribute('data-overflow-end')).toBe(false);
    // The font of the page that comes late: React does not know of it.
    slots('tab')[1]!.style.fontSize = '90px';
    slots('tab')[1]!.style.minInlineSize = '400px';
    await expect.poll(() => slot('tabs-list').hasAttribute('data-overflow-end')).toBe(true);
    await screen.rerender(example('B'));
  });

  test('gives the keyboard to the open tab when the app takes away the one that it is on', async () => {
    const example = (shown: typeof items): React.ReactElement => (
      <>
        <Tabs label="SK 112" items={shown} defaultValue="crew" />
        <TextField aria-label="Name" />
      </>
    );
    const screen = await renderAgainIn(design, example(items));
    await pressTab();
    await expect.element(screen.getByRole('tab', { name: 'Crew' })).toHaveFocus();
    await screen.rerender(example(items.slice(0, 3)));
    await expect.element(screen.getByRole('tab', { name: 'Facts' })).toHaveFocus();
  });
});
