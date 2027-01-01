import {
  Button,
  Menu,
  MenuCheckboxItem,
  MenuGroup,
  MenuItem,
  MenuLinkItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
} from '@helico-tech/ui';
import { SortableList } from '@helico-tech/ui/tree';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { holdFrames, pressTab, renderIn, settle, settleSize, slot, slots } from '../support/render';

/** As the link of a router. */
const RouterLink = ({ to, children, ...props }: React.ComponentProps<'a'> & { to: string }): React.ReactElement => (
  <a {...props} href={to}>
    {children}
  </a>
);
const highlighted = (): string | undefined =>
  document.querySelector('[data-slot="menu-item"][data-highlighted] [data-slot="menu-item-label"]')?.textContent;
const closed = async (): Promise<void> => {
  await expect.poll(() => slots('menu').length).toBe(0);
};

describe.each(designs)('Menu in $id', (design) => {
  test('works with the keyboard, and gives the focus back', async () => {
    const onPrint = vi.fn();
    const onMove = vi.fn();
    const screen = await renderIn(
      design,
      <Menu trigger={<Button>Actions</Button>}>
        <MenuItem onClick={onPrint} shortcut="⌘P">
          Print
        </MenuItem>
        <MenuItem onClick={onMove} disabled>
          Move
        </MenuItem>
        <MenuSeparator />
        <MenuItem tone="danger">Cancel crossing</MenuItem>
      </Menu>,
    );
    const trigger = screen.getByRole('button', { name: 'Actions' });
    await pressTab();
    await userEvent.keyboard('{Enter}');
    await expect.poll(highlighted).toBe('Print');
    // A disabled action can be reached, so that people learn that it exists.
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(highlighted).toBe('Move');
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(onMove).not.toHaveBeenCalled();
    await userEvent.keyboard('c');
    await expect.poll(highlighted).toBe('Cancel crossing');
    await userEvent.keyboard('{Escape}');
    await closed();
    await expect.element(trigger).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(highlighted).toBe('Print');
    await userEvent.keyboard('{Enter}');
    await closed();
    expect(onPrint).toHaveBeenCalledTimes(1);
  });

  test('takes the next key at once, before the browser has drawn a frame', async () => {
    const screen = await renderIn(
      design,
      <Menu trigger={<Button>Actions</Button>}>
        <MenuItem>Print</MenuItem>
        <MenuItem>Move</MenuItem>
      </Menu>,
    );
    await pressTab();
    const release = holdFrames();
    try {
      await userEvent.keyboard('{Enter}');
      await expect.poll(highlighted).toBe('Print');
      await userEvent.keyboard('{ArrowDown}');
      await expect.poll(highlighted).toBe('Move');
      await expect.element(screen.getByRole('menuitem', { name: 'Move' })).toHaveFocus();
    } finally {
      release();
    }
  });

  test('has one choice of several, links, and menus in a menu', async () => {
    const [onOrder, onMove] = [vi.fn(), vi.fn()];
    const screen = await renderIn(
      design,
      <Menu trigger={<Button>Arrange</Button>}>
        <MenuRadioGroup label="Order" value="time" onValueChange={onOrder}>
          <MenuRadioItem value="time">Time</MenuRadioItem>
          <MenuRadioItem value="port">Port</MenuRadioItem>
        </MenuRadioGroup>
        <MenuSub label="Move to">
          <MenuItem onClick={onMove}>Berth 1</MenuItem>
        </MenuSub>
        <MenuLinkItem href="#berths">All berths</MenuLinkItem>
      </Menu>,
    );
    const open = screen.getByRole('button', { name: 'Arrange' });
    await open.click();
    await expect.element(page.getByRole('menuitemradio', { name: 'Time' })).toHaveAttribute('aria-checked', 'true');
    await expect.element(page.getByRole('menuitem', { name: 'All berths' })).toHaveAttribute('href', '#berths');
    await page.getByRole('menuitemradio', { name: 'Port' }).click();
    expect(onOrder).toHaveBeenCalledWith('port');
    await userEvent.keyboard('{Escape}');
    await closed();
    await userEvent.keyboard('{Enter}');
    await expect.poll(highlighted).toBeDefined();
    await userEvent.keyboard('m');
    await expect.poll(highlighted).toBe('Move to');
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(page.getByRole('menuitem', { name: 'Berth 1' })).toHaveFocus();
    // The row says which menu is open, while the pointer or the keyboard is in the other one.
    expect(document.querySelector('[data-slot="menu-item"][data-popup-open]')!.textContent).toContain('Move to');
    await userEvent.keyboard('{Enter}');
    await closed();
    expect(onMove).toHaveBeenCalledTimes(1);
  });

  test('works with the pointer, and shows what is on', async () => {
    function Messages(): React.ReactElement {
      const [watched, setWatched] = React.useState(false);
      return (
        <Menu trigger={<Button>Actions</Button>}>
          <MenuGroup label="Messages">
            <MenuCheckboxItem checked={watched} onCheckedChange={setWatched}>
              Delays
            </MenuCheckboxItem>
          </MenuGroup>
        </Menu>
      );
    }
    const screen = await renderIn(design, <Messages />);
    const trigger = screen.getByRole('button', { name: 'Actions' });
    await trigger.click();
    await expect.element(screen.getByRole('group', { name: 'Messages' })).toBeVisible();
    const delays = screen.getByRole('menuitemcheckbox', { name: 'Delays' });
    await expect.element(delays).toHaveAttribute('aria-checked', 'false');
    await delays.click();
    await closed();
    await trigger.click();
    await expect.element(delays).toHaveAttribute('aria-checked', 'true');
  });

  test('follows the parent when it is controlled', async () => {
    const onOpenChange = vi.fn();
    const screen = await renderIn(
      design,
      <Menu trigger={<Button>Actions</Button>} open={false} onOpenChange={onOpenChange}>
        <MenuItem>Print</MenuItem>
      </Menu>,
    );
    await screen.getByRole('button', { name: 'Actions' }).click();
    await expect.poll(() => onOpenChange.mock.calls).toEqual([[true]]);
    await settle();
    expect(slots('menu')).toHaveLength(0);
  });

  test('leaves the focus alone when the app around it goes away', async () => {
    const other = document.createElement('button');
    document.body.append(other);
    try {
      const screen = await renderIn(
        design,
        <Menu trigger={<Button>Actions</Button>}>
          <MenuItem>Print</MenuItem>
        </Menu>,
      );
      await screen.getByRole('button', { name: 'Actions' }).click();
      await expect.poll(() => slots('menu').length).toBe(1);
      await screen.unmount();
      await settleSize();
      expect(document.activeElement).toBe(document.body);
    } finally {
      other.remove();
    }
  });

  test('scrolls a long list inside a small window', async () => {
    await page.viewport(320, 300);
    const screen = await renderIn(
      design,
      <Menu trigger={<Button>Move to</Button>}>
        {Array.from({ length: 40 }, (_, index) => (
          <MenuItem key={index}>{`Donaudampfschifffahrtsgesellschaftskapitänsmütze ${index}`}</MenuItem>
        ))}
      </Menu>,
    );
    await screen.getByRole('button', { name: 'Move to' }).click();
    await expect.poll(() => slots('menu').length).toBe(1);
    const box = slot('menu').getBoundingClientRect();
    expect(box.top).toBeGreaterThanOrEqual(0);
    expect(box.bottom).toBeLessThanOrEqual(300);
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(320);
    expect(slot('menu').scrollHeight).toBeGreaterThan(slot('menu').clientHeight);
    expect(slot('menu').scrollWidth).toBeLessThanOrEqual(slot('menu').clientWidth);
  });

  test('has a menu in it that opens at the side where people read on, and that can be disabled', async () => {
    const [onAll, ref] = [vi.fn((event: React.MouseEvent) => event.preventDefault()), vi.fn()];
    await renderIn(
      design,
      <Menu trigger={<Button>Arrange</Button>}>
        <MenuSub label="Move to" icon={<svg viewBox="0 0 24 24" />}>
          <MenuItem>Berth 1</MenuItem>
        </MenuSub>
        <MenuSub label="Send to" disabled>
          <MenuItem>Crew</MenuItem>
        </MenuSub>
        <MenuLinkItem render={<RouterLink ref={ref} to="#routed" />} onClick={onAll} shortcut="Mod+B">
          All berths
        </MenuLinkItem>
      </Menu>,
      { direction: 'rtl', platform: 'other' },
    );
    await pressTab();
    await userEvent.keyboard('{Enter}');
    await expect.poll(highlighted).toBe('Move to');
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(page.getByRole('menuitem', { name: 'Berth 1' })).toHaveFocus();
    // One level back, and not all of it.
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => slots('menu').length).toBe(1);
    await expect.element(page.getByRole('menuitem', { name: 'Move to' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(highlighted).toBe('Send to');
    await userEvent.keyboard('{ArrowLeft}');
    await settle();
    expect(slots('menu')).toHaveLength(1);
    await userEvent.keyboard('{ArrowDown}');
    const all = page.getByRole('menuitem', { name: 'All berths Ctrl B' });
    await expect.element(all).toHaveFocus();
    expect(all.element().getAttribute('href')).toBe('#routed');
    expect(ref).toHaveBeenCalledWith(all.element());
    await userEvent.keyboard('{Enter}');
    await closed();
    expect(onAll).toHaveBeenCalledTimes(1);
  });

  test('the keyboard goes on behind a row that its menu takes away', async () => {
    function Ships(): React.ReactElement {
      const [ships, setShips] = React.useState(['Tern', 'Gull', 'Eider']);
      return (
        <main>
          {ships.map((ship) => (
            <Menu key={ship} trigger={<Button>{ship}</Button>}>
              <MenuItem onClick={() => setShips(ships.filter((one) => one !== ship))}>Delete</MenuItem>
            </Menu>
          ))}
        </main>
      );
    }
    await renderIn(design, <Ships />);
    (page.getByRole('button', { name: 'Gull' }).element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => slots('menu').length).toBe(1);
    await expect.poll(() => slot('menu').contains(document.activeElement)).toBe(true);
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => slots('menu').length).toBe(0);
    await expect.element(page.getByRole('button', { name: 'Eider' })).toHaveFocus();
  });
});

test('stays open after the first press after a drag, for which Safari sends no pointerdown', async () => {
  const screen = await renderIn(
    designs.at(-1)!,
    <>
      <SortableList
        aria-label="Stops"
        items={['Veldhaven', 'Sundholm', 'Marsk']}
        getKey={(stop) => stop}
        getName={(stop) => stop}
        renderItem={(stop) => stop}
        onReorder={() => {}}
      />
      <Menu trigger={<Button>Actions</Button>}>
        <MenuItem>Print</MenuItem>
      </Menu>
    </>,
  );
  const actions = screen.getByRole('button', { name: 'Actions' });
  const button = actions.element();
  await screen.getByRole('button', { name: 'Move Veldhaven' }).dropTo(screen.getByText('Marsk', { exact: true }));
  // As long as a person presses.
  await actions.click({ delay: 150 });
  await settle();
  expect(button.getAttribute('aria-expanded')).toBe('true');
  await actions.click({ delay: 150, force: true });
  await settle();
  expect(button.getAttribute('aria-expanded')).toBe('false');
});
